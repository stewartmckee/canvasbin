package httpapi

import (
	"net/http"
	"net/url"
	"testing"
)

func TestConnectNext(t *testing.T) {
	ok := "/oauth/authorize?client_id=x&state=y"
	for in, want := range map[string]string{
		ok:                                       ok,
		"":                                       "",
		"/":                                      "",
		"/account":                               "",
		"//evil.example/oauth/authorize?":        "",
		"https://evil.example/oauth/authorize?a": "",
		"/oauth/authorize?a=\\b":                 "",
		"/oauth/authorize?a=\nb":                 "",
	} {
		if got := connectNext(in); got != want {
			t.Errorf("connectNext(%q) = %q, want %q", in, got, want)
		}
	}
}

// A new account made while connecting an AI app gets a verification link that
// lands back on the consent screen, not the home page.
func TestVerifyReturnsToConnect(t *testing.T) {
	e := newEnv(t, true, 5)
	c := e.newClient(t)
	email := uniq("connect")
	next := "/oauth/authorize?client_id=abc&state=xyz&response_type=code"
	c.want(201, "POST", "/api/register", map[string]string{"email": email, "password": "password123", "next": next})
	link := e.mail.get("verify", email)
	u, err := url.Parse(link)
	if err != nil || u.Query().Get("next") != next {
		t.Fatalf("verify link %q does not carry next", link)
	}
	resp, err := c.c.Get(e.srv.URL + "/verify?" + u.RawQuery)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusSeeOther || resp.Header.Get("Location") != next {
		t.Fatalf("verify: %d %q, want redirect to %q", resp.StatusCode, resp.Header.Get("Location"), next)
	}

	// Anything other than the consent screen is dropped from the link.
	other := uniq("plain")
	c2 := e.newClient(t)
	c2.want(201, "POST", "/api/register", map[string]string{"email": other, "password": "password123", "next": "https://evil.example/"})
	if u, _ := url.Parse(e.mail.get("verify", other)); u == nil || u.Query().Has("next") {
		t.Fatalf("unexpected next in %q", e.mail.get("verify", other))
	}
}
