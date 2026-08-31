function KeyboardShortcuts() {
  return (
    <div className="help-page">
      <div className="help-header">
        <h1>Keyboard Shortcuts</h1>
        <p className="help-subtitle">Searchable keyboard shortcut reference</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>Global</h2>
          <table className="help-table">
            <thead>
              <tr>
                <th>Shortcut</th>
                <th>Action</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>K</kbd></td>
                <td>Command Palette</td>
                <td className="status-implemented">IMPLEMENTED</td>
              </tr>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>S</kbd></td>
                <td>Save</td>
                <td className="status-implemented">WORKBENCH</td>
              </tr>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>O</kbd></td>
                <td>Open</td>
                <td className="status-implemented">WORKBENCH</td>
              </tr>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>Z</kbd></td>
                <td>Undo</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd></td>
                <td>Redo</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>F</kbd></td>
                <td>Fit View</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>F11</kbd></td>
                <td>Full Screen</td>
                <td className="status-planned">PLANNED</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section className="help-section">
          <h2>Editing</h2>
          <table className="help-table">
            <thead>
              <tr>
                <th>Shortcut</th>
                <th>Action</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>X</kbd></td>
                <td>Cut</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>C</kbd></td>
                <td>Copy</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>V</kbd></td>
                <td>Paste</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>Ctrl</kbd> + <kbd>D</kbd></td>
                <td>Duplicate</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>Delete</kbd></td>
                <td>Delete</td>
                <td className="status-planned">PLANNED</td>
              </tr>
              <tr>
                <td><kbd>F2</kbd></td>
                <td>Rename</td>
                <td className="status-planned">PLANNED</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

export default KeyboardShortcuts;
