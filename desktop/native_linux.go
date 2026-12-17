// Linux builds are for local UI and file-operation tests only.
package main

import (
	"errors"
	"os"
)

func moveNew(a, b string) error   { return os.Rename(a, b) }
func pickFolder() (string, error) { return "", errors.New("Windows required") }
func openURL(string) error        { return errors.New("Open the printed link") }
func launch(string, string) error { return errors.New("Windows required") }
