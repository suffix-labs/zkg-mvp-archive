package utils

import (
	"bufio"
	"fmt"
	"os"
	"strings"
	"syscall"

	"golang.org/x/term"
)

// PromptForInput prompts the user for input with a given message
func PromptForInput(message string) (string, error) {
	fmt.Print(message)
	reader := bufio.NewReader(os.Stdin)
	input, err := reader.ReadString('\n')
	if err != nil {
		return "", err
	}
	return strings.TrimSpace(input), nil
}

// PromptForPassword prompts the user for a password (hidden input)
func PromptForPassword(message string) (string, error) {
	fmt.Print(message)

	// Get the file descriptor for stdin
	fd := int(syscall.Stdin)

	// Read password without echoing
	bytePassword, err := term.ReadPassword(fd)
	if err != nil {
		return "", err
	}

	// Print a newline since the user's Enter key press wasn't echoed
	fmt.Println()

	return strings.TrimSpace(string(bytePassword)), nil
}

// ConfirmAction asks for user confirmation
func ConfirmAction(message string) bool {
	for {
		fmt.Printf("%s (y/N): ", message)
		reader := bufio.NewReader(os.Stdin)
		response, err := reader.ReadString('\n')
		if err != nil {
			return false
		}

		response = strings.ToLower(strings.TrimSpace(response))
		if response == "y" || response == "yes" {
			return true
		} else if response == "n" || response == "no" || response == "" {
			return false
		}
		fmt.Println("Please enter 'y' or 'n'")
	}
}
