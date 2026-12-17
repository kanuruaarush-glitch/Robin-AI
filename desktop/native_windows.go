package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"syscall"
	"time"
	"unsafe"
)

func ptr(s string) *uint16 { return syscall.StringToUTF16Ptr(s) }

var shell = syscall.NewLazyDLL("shell32.dll")

func moveNew(from, to string) error { return syscall.MoveFile(ptr(from), ptr(to)) }
func pickFolder() (string, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	ole := syscall.NewLazyDLL("ole32.dll")
	ole.NewProc("OleInitialize").Call(0)
	defer ole.NewProc("OleUninitialize").Call()
	type browseInfo struct {
		Owner, Root     uintptr
		Display, Title  *uint16
		Flags           uint32
		Callback, Param uintptr
		Image           int32
	}
	var name, path [260]uint16
	info := browseInfo{Display: &name[0], Title: ptr("Select a folder to preview. Only files directly inside it will be considered."), Flags: 0x51}
	item, _, _ := shell.NewProc("SHBrowseForFolderW").Call(uintptr(unsafe.Pointer(&info)))
	if item == 0 {
		return "", fmt.Errorf("No folder selected.")
	}
	defer ole.NewProc("CoTaskMemFree").Call(item)
	ok, _, _ := shell.NewProc("SHGetPathFromIDListW").Call(item, uintptr(unsafe.Pointer(&path[0])))
	if ok == 0 {
		return "", fmt.Errorf("Choose a local folder.")
	}
	dir := syscall.UTF16ToString(path[:])
	if len(dir) < 4 || dir[1] != ':' {
		return "", fmt.Errorf("Choose a folder inside a local drive.")
	}
	return dir, nil
}
func openURL(url string) error {
	result, _, _ := shell.NewProc("ShellExecuteW").Call(0, uintptr(unsafe.Pointer(ptr("open"))), uintptr(unsafe.Pointer(ptr(url))), 0, 0, 1)
	if result <= 32 {
		return fmt.Errorf("Could not open the default browser.")
	}
	return nil
}
func launch(action, body string) error {
	root := os.Getenv("SystemRoot")
	var cmd *exec.Cmd
	switch action {
	case "calculator":
		cmd = exec.Command(filepath.Join(root, "System32", "calc.exe"))
	case "paint":
		cmd = exec.Command(filepath.Join(root, "System32", "mspaint.exe"))
	case "notepad":
		cmd = exec.Command(filepath.Join(root, "System32", "notepad.exe"))
	case "note", "folder":
		home, err := os.UserHomeDir()
		if err != nil {
			return err
		}
		dir := filepath.Join(home, "Robin Notes")
		if err = os.MkdirAll(dir, 0700); err != nil {
			return err
		}
		if action == "folder" {
			cmd = exec.Command(filepath.Join(root, "explorer.exe"), dir)
			break
		}
		f, err := os.CreateTemp(dir, time.Now().Format("2006-01-02 150405")+"-*.txt")
		if err != nil {
			return err
		}
		_, err = f.WriteString(body)
		closeErr := f.Close()
		if err != nil {
			return err
		}
		if closeErr != nil {
			return closeErr
		}
		cmd = exec.Command(filepath.Join(root, "System32", "notepad.exe"), f.Name())
	case "kaggle":
		return openURL("https://www.kaggle.com/code")
	case "github":
		return openURL("https://github.com/kanuruaarush-glitch/Robin-AI")
	case "docs":
		return openURL("https://docs.google.com/")
	case "khan":
		return openURL("https://www.khanacademy.org/")
	default:
		return fmt.Errorf("Unsupported action.")
	}
	if err := cmd.Start(); err != nil {
		return err
	}
	return cmd.Process.Release()
}
