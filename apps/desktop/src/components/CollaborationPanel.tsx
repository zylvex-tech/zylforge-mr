import React, { useState, useCallback, useRef, useEffect } from 'react';
import { collaborationManager } from '../domain/collaboration';

interface Peer {
  id: string;
  name: string;
  connected: boolean;
}

interface CollaborationSession {
  id: string;
  peers: Peer[];
  isHost: boolean;
}

interface CollaborationPanelProps {
  onSessionChange?: (session: CollaborationSession | null) => void;
}

/**
 * Collaboration panel for WebRTC peer-to-peer data channel.
 *
 * This implements manual offer/answer exchange (copy-paste) for local network
 * collaboration without requiring a signaling server. For internet-wide
 * collaboration, a signaling server would be needed.
 */
export const CollaborationPanel: React.FC<CollaborationPanelProps> = ({
  onSessionChange
}) => {
  const [session, setSession] = useState<CollaborationSession | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [offerCode, setOfferCode] = useState('');
  const [answerCode, setAnswerCode] = useState('');
  const [error, setError] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);

  // Generate a random session ID
  const generateSessionId = useCallback(() => {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }, []);

  // Create a new collaboration session (host)
  const createSession = useCallback(async () => {
    try {
      setError('');
      const sessionId = generateSessionId();

      const pc = new RTCPeerConnection({
        iceServers: [] // No STUN/TURN needed for local network
      });

      peerConnectionRef.current = pc;

      // Create data channel for model synchronization
      const channel = pc.createDataChannel('zylforge-sync', {
        ordered: true
      });

      dataChannelRef.current = channel;

      channel.onopen = () => {
        console.log('Data channel opened');
      };

      channel.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleRemoteMessage(message);
        } catch (err) {
          console.error('Failed to parse message:', err);
        }
      };

      // Create offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Wait for ICE gathering to complete
      await new Promise<void>((resolve) => {
        pc.onicecandidate = (event) => {
          if (!event.candidate) {
            resolve();
          }
        };
        // Timeout after 2 seconds
        setTimeout(resolve, 2000);
      });

      const offerString = btoa(JSON.stringify(pc.localDescription));
      setOfferCode(offerString);

      const newSession: CollaborationSession = {
        id: sessionId,
        peers: [],
        isHost: true
      };

      setSession(newSession);
      onSessionChange?.(newSession);

    } catch (err) {
      setError(`Failed to create session: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [generateSessionId, onSessionChange]);

  // Join an existing session (peer)
  const joinSession = useCallback(async () => {
    if (!joinCode.trim()) {
      setError('Please enter the host\'s offer code');
      return;
    }

    try {
      setError('');
      setIsConnecting(true);

      const pc = new RTCPeerConnection({
        iceServers: []
      });

      peerConnectionRef.current = pc;

      // Handle incoming data channel
      pc.ondatachannel = (event) => {
        const channel = event.channel;
        dataChannelRef.current = channel;

        channel.onopen = () => {
          console.log('Data channel opened');
        };

        channel.onmessage = (msgEvent) => {
          try {
            const message = JSON.parse(msgEvent.data);
            handleRemoteMessage(message);
          } catch (err) {
            console.error('Failed to parse message:', err);
          }
        };
      };

      // Parse offer and set remote description
      const offer = JSON.parse(atob(joinCode));
      await pc.setRemoteDescription(new RTCSessionDescription(offer));

      // Create answer
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      // Wait for ICE gathering
      await new Promise<void>((resolve) => {
        pc.onicecandidate = (event) => {
          if (!event.candidate) {
            resolve();
          }
        };
        setTimeout(resolve, 2000);
      });

      const answerString = btoa(JSON.stringify(pc.localDescription));
      setAnswerCode(answerString);

      const newSession: CollaborationSession = {
        id: 'joined-' + generateSessionId(),
        peers: [{
          id: 'host',
          name: 'Session Host',
          connected: true
        }],
        isHost: false
      };

      setSession(newSession);
      onSessionChange?.(newSession);
      setIsConnecting(false);

    } catch (err) {
      setError(`Failed to join session: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setIsConnecting(false);
    }
  }, [joinCode, generateSessionId, onSessionChange]);

  // Complete connection (host receives answer)
  const completeConnection = useCallback(async () => {
    if (!answerCode.trim()) {
      setError('Please enter the peer\'s answer code');
      return;
    }

    try {
      setError('');
      const pc = peerConnectionRef.current;
      if (!pc) {
        setError('No peer connection available');
        return;
      }

      const answer = JSON.parse(atob(answerCode));
      await pc.setRemoteDescription(new RTCSessionDescription(answer));

      // Update session with connected peer
      if (session) {
        const updatedSession = {
          ...session,
          peers: [...session.peers, {
            id: 'peer-' + Date.now(),
            name: 'Connected Peer',
            connected: true
          }]
        };
        setSession(updatedSession);
        onSessionChange?.(updatedSession);
      }

    } catch (err) {
      setError(`Failed to complete connection: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [answerCode, session, onSessionChange]);

  // Handle remote messages: feed any change payload into the CRDT merger so the
  // local model converges with the remote peer. The CollaborationManager fans the
  // merged change out to registered listeners (the live editor/model store).
  const handleRemoteMessage = useCallback((message: any) => {
    try {
      const change = message as {
        id: string;
        featureId: string;
        operation: "add" | "update" | "delete";
        timestamp: number;
        data: unknown;
      };
      if (change && typeof change.featureId === "string") {
        collaborationManager.applyRemoteChange(change);
      }
    } catch (err) {
      console.error("Failed to apply remote change:", err);
    }
  }, []);

  // Broadcast a change to the connected peer(s). The manager owns the CRDT
  // merge and fans the payload out over the registered WebRTC transport (set
  // when a data channel opens) plus any sync-backend push on the next sync().
  const broadcastChange = useCallback((change: {
    id: string;
    featureId: string;
    operation: "add" | "update" | "delete";
    timestamp: number;
    data: unknown;
  }) => {
    collaborationManager.broadcastChange(change);
  }, []);

  // Register / clear the WebRTC transport so manager.broadcastChange() sends
  // over the data channel whenever it is open.
  useEffect(() => {
    collaborationManager.setTransport((payload) => {
      if (dataChannelRef.current?.readyState === "open") {
        dataChannelRef.current.send(payload);
      }
    });
    return () => {
      collaborationManager.setTransport(null);
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
    };
  }, []);

  return (
    <div className="collaboration-panel">
      <h3>Collaboration</h3>

      {error && (
        <div className="error-message" style={{ color: 'red', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {!session ? (
        <div className="session-options">
          <div className="create-session">
            <h4>Host a Session</h4>
            <p>Start a collaboration session and invite others to join.</p>
            <button onClick={createSession} className="primary-button">
              Create Session
            </button>
          </div>

          <div className="join-session">
            <h4>Join a Session</h4>
            <p>Paste the host's offer code to connect.</p>
            <textarea
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Paste offer code here..."
              rows={4}
              style={{ width: '100%', marginBottom: '0.5rem' }}
            />
            <button
              onClick={joinSession}
              disabled={isConnecting}
              className="primary-button"
            >
              {isConnecting ? 'Connecting...' : 'Join Session'}
            </button>
          </div>
        </div>
      ) : (
        <div className="active-session">
          <h4>Session: {session.id}</h4>
          <p>Status: {session.isHost ? 'Hosting' : 'Connected'}</p>

          {offerCode && session.isHost && (
            <div className="offer-display">
              <h5>Your Offer Code (share with peer):</h5>
              <textarea
                value={offerCode}
                readOnly
                rows={4}
                style={{ width: '100%' }}
              />
              <button
                onClick={() => navigator.clipboard.writeText(offerCode)}
                className="secondary-button"
              >
                Copy Offer
              </button>
            </div>
          )}

          {session.isHost && (
            <div className="answer-input">
              <h5>Peer's Answer Code:</h5>
              <textarea
                value={answerCode}
                onChange={(e) => setAnswerCode(e.target.value)}
                placeholder="Paste answer code here..."
                rows={4}
                style={{ width: '100%' }}
              />
              <button onClick={completeConnection} className="primary-button">
                Complete Connection
              </button>
            </div>
          )}

          {answerCode && !session.isHost && (
            <div className="answer-display">
              <h5>Your Answer Code (send to host):</h5>
              <textarea
                value={answerCode}
                readOnly
                rows={4}
                style={{ width: '100%' }}
              />
              <button
                onClick={() => navigator.clipboard.writeText(answerCode)}
                className="secondary-button"
              >
                Copy Answer
              </button>
            </div>
          )}

          <div className="peers-list">
            <h5>Connected Peers:</h5>
            <ul>
              {session.peers.map((peer, index) => (
                <li key={index}>
                  {peer.name} - {peer.connected ? '✓ Connected' : '⏳ Connecting'}
                </li>
              ))}
            </ul>
          </div>

          <hr />
          <h5>Broadcast a change</h5>
          <p style={{ fontSize: 12, color: '#5a6a7a' }}>
            Send a feature change to the connected peer. It is merged into the local
            CRDT model and dispatched to registered listeners.
          </p>
          <button
            onClick={() =>
              broadcastChange({
                id: `manual-${Date.now()}`,
                featureId: `feature-${Date.now()}`,
                operation: 'update',
                timestamp: Date.now(),
                data: { note: 'Manual broadcast from collaboration panel' },
              })
            }
            className="primary-button"
          >
            Broadcast sample change
          </button>

          <button
            onClick={() => {
              if (peerConnectionRef.current) {
                peerConnectionRef.current.close();
              }
              setSession(null);
              setOfferCode('');
              setAnswerCode('');
              onSessionChange?.(null);
            }}
            className="danger-button"
          >
            Leave Session
          </button>
        </div>
      )}

      <div className="collaboration-notes" style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#888' }}>
        <p><strong>Note:</strong> This collaboration system works over local network without a signaling server.</p>
        <p>For internet-wide collaboration, a signaling server would be required to exchange WebRTC offers/answers.</p>
      </div>
    </div>
  );
};

export default CollaborationPanel;
