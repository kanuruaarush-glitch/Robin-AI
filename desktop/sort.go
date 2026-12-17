package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

type Move struct{ From, To string }

var groups = map[string]string{
	".pdf": "Documents", ".docx": "Documents", ".txt": "Documents", ".md": "Documents", ".pptx": "Documents",
	".xlsx": "Tables", ".csv": "Tables", ".ods": "Tables",
	".png": "Images", ".jpg": "Images", ".jpeg": "Images", ".gif": "Images", ".webp": "Images",
	".mp3": "Audio", ".wav": "Audio", ".flac": "Audio", ".mp4": "Video", ".mov": "Video", ".mkv": "Video",
}

func preview(dir string) ([]Move, error) {
	files, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}
	moves := []Move{}
	for _, file := range files {
		name := file.Name()
		group := groups[strings.ToLower(filepath.Ext(name))]
		if group == "" || strings.HasPrefix(name, ".") || !file.Type().IsRegular() {
			continue
		}
		dest := filepath.Join("Robin Sorted", group, name)
		if _, err := os.Lstat(filepath.Join(dir, dest)); !os.IsNotExist(err) {
			continue
		}
		moves = append(moves, Move{name, dest})
		if len(moves) == 100 {
			break
		}
	}
	return moves, nil
}

// Reject links and junctions in the destination path. The OS move must fail on a collision.
func moveOne(dir string, m Move) error {
	for _, p := range []string{m.From, m.To} {
		if !filepath.IsLocal(p) {
			return fmt.Errorf("invalid path")
		}
		path := dir
		for _, part := range strings.Split(filepath.Dir(p), string(filepath.Separator)) {
			path = filepath.Join(path, part)
			info, err := os.Lstat(path)
			if os.IsNotExist(err) && p == m.To {
				if err = os.Mkdir(path, 0700); err != nil {
					return err
				}
				info, err = os.Lstat(path)
			}
			if err != nil || !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
				return fmt.Errorf("unsafe folder")
			}
		}
	}
	from, to := filepath.Join(dir, m.From), filepath.Join(dir, m.To)
	info, err := os.Lstat(from)
	if err != nil || !info.Mode().IsRegular() {
		return fmt.Errorf("source changed")
	}
	if _, err = os.Lstat(to); !os.IsNotExist(err) {
		return fmt.Errorf("destination exists")
	}
	return moveNew(from, to)
}

func apply(dir string, plan []Move) (reverse, failed []Move) {
	for _, m := range plan {
		if err := moveOne(dir, m); err != nil {
			failed = append(failed, m)
		} else {
			reverse = append(reverse, Move{m.To, m.From})
		}
	}
	return
}
