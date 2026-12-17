package main

import (
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestFiles(t *testing.T) {
	dir := t.TempDir()
	write := func(name string) {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(name), 0600); err != nil {
			t.Fatal(err)
		}
	}
	write("Notes.txt")
	write("Sketch.JPG")
	write("App.exe")
	write(".private.pdf")
	os.Mkdir(filepath.Join(dir, "sub"), 0700)
	write("sub/nested.pdf")
	p, err := preview(dir)
	if err != nil || len(p) != 2 {
		t.Fatal(p, err)
	}
	undo, failed := apply(dir, p)
	if len(undo) != 2 || len(failed) != 0 {
		t.Fatal(undo, failed)
	}
	write("Notes.txt")
	if p, _ := preview(dir); len(p) != 0 {
		t.Fatal(p)
	}
	_, failed = apply(dir, undo)
	if len(failed) != 1 || failed[0].To != "Notes.txt" {
		t.Fatal(failed)
	}
	if b, err := os.ReadFile(filepath.Join(dir, "Sketch.JPG")); err != nil || string(b) != "Sketch.JPG" {
		t.Fatal(err)
	}
	if moveOne(dir, Move{"Notes.txt", "../outside"}) == nil {
		t.Fatal("escaped")
	}
}
func TestLinks(t *testing.T) {
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, "note.txt"), nil, 0600)
	if os.Symlink(t.TempDir(), filepath.Join(dir, "Robin Sorted")) != nil {
		t.Skip()
	}
	if moveOne(dir, Move{"note.txt", "Robin Sorted/Documents/note.txt"}) == nil {
		t.Fatal("followed link")
	}
}
func TestSession(t *testing.T) {
	const host = "127.0.0.1:31234"
	h := handler(host, "secret")
	for _, c := range []struct {
		host, origin, key string
		code              int
	}{
		{host, "http://" + host, "secret", 200}, {host, "http://" + host, "", 403}, {host, "https://example.com", "secret", 403}, {"example.com", "http://" + host, "secret", 403},
	} {
		r := httptest.NewRequest("POST", "http://"+c.host+"/action", strings.NewReader(`{"action":"state"}`))
		r.Header.Set("Origin", c.origin)
		r.Header.Set("X-Robin-Session", c.key)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != c.code {
			t.Fatal(w.Code)
		}
	}
}
