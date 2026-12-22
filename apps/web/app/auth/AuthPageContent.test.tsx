import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { params, authPanelProps } = vi.hoisted(() => ({ params: { current: new URLSearchParams() }, authPanelProps: vi.fn() }));

vi.mock("next/navigation", () => ({ useSearchParams: () => params.current }));
vi.mock("@/components/AuthPanel", () => ({
  default: (props: Record<string, unknown>) => {
    authPanelProps(props);
    return null;
  },
}));

import AuthPageContent, { AuthPageFallback } from "./AuthPageContent";

const render = (query: string) => {
  params.current = new URLSearchParams(query);
  return renderToStaticMarkup(<AuthPageContent />);
};

beforeEach(() => authPanelProps.mockClear());

describe("AuthPageContent", () => {
  it("shows sign-in by default", () => {
    expect(render("")).toContain("Sign in to SingJam");
    expect(authPanelProps).toHaveBeenCalledWith({ inviteToken: undefined, defaultMode: "signin", next: undefined });
  });

  it("shows sign-up for mode=signup and passes next through", () => {
    expect(render("mode=signup&next=%2Fjams")).toContain("Create your SingJam account");
    expect(authPanelProps).toHaveBeenCalledWith({ inviteToken: undefined, defaultMode: "signup", next: "/jams" });
  });

  it("shows the invite heading and signs up with the invite token", () => {
    expect(render("invite=tok123")).toContain("invited to a jam");
    expect(authPanelProps).toHaveBeenCalledWith({ inviteToken: "tok123", defaultMode: "signup", next: undefined });
  });

  it("explains a code verifier error in plain words and shows other errors as sent", () => {
    expect(render("error=invalid%20code%20verifier")).toContain("verify that link");
    expect(render("error=Link%20expired")).toContain("Link expired");
  });

  it("shows an error containing a literal % instead of crashing", () => {
    expect(render("error=Rate%20limit%20100%25")).toContain("Rate limit 100%");
  });
});

describe("AuthPageFallback", () => {
  it("names no mode, so invite and sign-up visitors never see the sign-in heading first", () => {
    const html = renderToStaticMarkup(<AuthPageFallback />);
    expect(html).not.toContain("<h1");
    expect(html).not.toContain("Sign in");
  });
});
