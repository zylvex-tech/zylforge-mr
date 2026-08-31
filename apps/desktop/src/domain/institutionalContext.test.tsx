import { useEffect } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  INSTITUTIONAL_CONTEXTS,
  type InstitutionalContext,
  type OrganisationType,
  contextForOrganisationType,
  isInstitutionalContext,
  roleForDiscoveryRole,
} from "./institutionalContext";
import {
  InstitutionalContextProvider,
  useInstitutionalContext,
} from "../contexts/InstitutionalContext";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("institutional context domain", () => {
  it("defines the shared platform context vocabulary", () => {
    expect(INSTITUTIONAL_CONTEXTS).toEqual([
      "personal",
      "engineering",
      "education",
      "research",
      "enterprise",
      "government",
      "defence_aerospace",
    ] satisfies InstitutionalContext[]);
  });

  it("maps personal organisation to personal context", () => {
    expect(contextForOrganisationType("personal" satisfies OrganisationType)).toBe("personal");
  });

  it("maps company organisation to engineering context", () => {
    expect(contextForOrganisationType("company" satisfies OrganisationType)).toBe("engineering");
  });

  it("maps university and polytechnic organisations to education context", () => {
    expect(contextForOrganisationType("university" satisfies OrganisationType)).toBe("education");
    expect(contextForOrganisationType("polytechnic" satisfies OrganisationType)).toBe("education");
  });

  it("maps research organisation to research context", () => {
    expect(contextForOrganisationType("research" satisfies OrganisationType)).toBe("research");
  });

  it("maps government organisation to government context", () => {
    expect(contextForOrganisationType("government" satisfies OrganisationType)).toBe("government");
  });

  it("maps defence and aerospace organisation to the shared defence context", () => {
    expect(contextForOrganisationType("defence_aerospace" satisfies OrganisationType)).toBe("defence_aerospace");
  });

  it("does not treat context classification as a capability grant", () => {
    const context: InstitutionalContext = contextForOrganisationType("research");
    expect(context).toBe("research");
  });

  it("keeps context classification separate from authorization", () => {
    expect(isInstitutionalContext("defence_aerospace")).toBe(true);
    expect(isInstitutionalContext("research")).toBe(true);
    expect(isInstitutionalContext("personal")).toBe(false);
  });

  it("maps guest discovery to no authenticated role", () => {
    expect(roleForDiscoveryRole("guest")).toBeNull();
  });

  it("maps lecturer discovery to the existing instructor role", () => {
    expect(roleForDiscoveryRole("lecturer")).toBe("instructor");
  });

  it("preserves student, engineer, and administrator role distinctions", () => {
    expect(roleForDiscoveryRole("student")).toBe("student");
    expect(roleForDiscoveryRole("engineer")).toBe("engineer");
    expect(roleForDiscoveryRole("administrator")).toBe("administrator");
  });

  it("updates the live provider and restores it after reload", () => {
    let setContext: ReturnType<typeof useInstitutionalContext>["setInstitutionalContext"] | undefined;
    const values: Array<ReturnType<typeof useInstitutionalContext>["institutional"]> = [];

    function Probe() {
      const value = useInstitutionalContext();
      setContext = value.setInstitutionalContext;
      useEffect(() => {
        values.push(value.institutional);
      }, [value.institutional]);
      return null;
    }

    const first = render(
      <InstitutionalContextProvider>
        <Probe />
      </InstitutionalContextProvider>,
    );

    expect(setContext).toBeDefined();
    act(() => setContext!("research", "research"));
    expect(values[values.length - 1]).toEqual({ context: "research", organisationType: "research" });

    first.unmount();
    render(
      <InstitutionalContextProvider>
        <Probe />
      </InstitutionalContextProvider>,
    );

    expect(values[values.length - 1]).toEqual({ context: "research", organisationType: "research" });
  });
});
