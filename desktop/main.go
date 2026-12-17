package main

import (
	"crypto/rand"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"sync"
	"time"
)

//go:embed ui/*
var assets embed.FS

type session struct {
	sync.Mutex
	folder, undoFolder string
	plan, undo         []Move
}
type result struct {
	Message string
	Folder  string
	Plan    []Move
	Undo    int
	Failed  []Move
}

func (s *session) run(action, body string) result {
	s.Lock()
	defer s.Unlock()
	var msg string
	var failed []Move
	switch action {
	case "state":
	case "choose":
		dir, err := pickFolder()
		if err != nil {
			msg = err.Error()
			break
		}
		plan, err := preview(dir)
		if err != nil {
			msg = "Could not list this folder."
			break
		}
		s.folder, s.plan = dir, plan
		msg = fmt.Sprintf("%d files ready for review.", len(plan))
	case "move":
		if len(s.plan) == 0 {
			msg = "Choose a folder first."
			break
		}
		reverse, skipped := apply(s.folder, s.plan)
		if len(reverse) > 0 {
			s.undoFolder, s.undo = s.folder, reverse
		}
		s.plan = nil
		failed = skipped
		msg = fmt.Sprintf("Moved %d files. Skipped %d.", len(reverse), len(skipped))
	case "undo":
		restored, skipped := apply(s.undoFolder, s.undo)
		s.undo = skipped
		s.plan = nil
		failed = skipped
		msg = fmt.Sprintf("Restored %d files. Skipped %d.", len(restored), len(skipped))
	default:
		if err := launch(action, body); err != nil {
			msg = err.Error()
		} else {
			msg = "Launch requested."
		}
	}
	return result{msg, s.folder, s.plan, len(s.undo), failed}
}

func handler(host, token string) http.Handler {
	ui, _ := fs.Sub(assets, "ui")
	files := http.FileServer(http.FS(ui))
	state := new(session)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Host != host {
			http.Error(w, "Invalid host", 403)
			return
		}
		if r.URL.Path != "/action" {
			if r.Method != http.MethodGet {
				http.Error(w, "GET required", 405)
				return
			}
			files.ServeHTTP(w, r)
			return
		}
		if r.Method != "POST" || r.Header.Get("Origin") != "http://"+host || r.Header.Get("X-Robin-Session") != token {
			http.Error(w, "Open the window launched by Robin.", 403)
			return
		}
		var req struct{ Action, Body string }
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 65536)).Decode(&req) != nil {
			http.Error(w, "Invalid request", 400)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		if req.Action == "quit" {
			json.NewEncoder(w).Encode(result{Message: "Robin has stopped. Close this tab."})
			time.AfterFunc(time.Second, func() { os.Exit(0) })
			return
		}
		json.NewEncoder(w).Encode(state.run(req.Action, req.Body))
	})
}

func main() {
	l, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		fmt.Println(err)
		return
	}
	host := l.Addr().String()
	var secret [32]byte
	if _, err = rand.Read(secret[:]); err != nil {
		panic(err)
	}
	token := hex.EncodeToString(secret[:])
	url := "http://" + host + "/#" + token
	fmt.Println("Robin Cowork is running on this PC. Close this console to stop.\nKeep the private session link on this device.")
	if err = openURL(url); err != nil {
		fmt.Println(url)
	}
	srv := http.Server{Handler: handler(host, token), ReadHeaderTimeout: 5 * time.Second}
	fmt.Println(srv.Serve(l))
}
