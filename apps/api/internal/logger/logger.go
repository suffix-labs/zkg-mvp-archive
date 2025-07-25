package logger

import (
	"context"
	"io"
	"log/slog"
	"os"

	"github.com/zkgenomics/zkgenomics-api/internal/config"
)

// Logger is a custom wrapper around slog.Logger
type Logger struct {
	*slog.Logger
}

// LoggerKey is the key used to retrieve the logger from the context
type LoggerKey struct{}

// Options for configuring the logger
type Options struct {
	Level      slog.Level
	AddSource  bool
	JSONOutput bool
	Output     io.Writer
}

// New creates a new logger with the given options
func New(cfg *config.Config) *Logger {
	opts := &Options{
		Level:      getLevelFromConfig(cfg),
		AddSource:  cfg.Server.Env != "production",
		JSONOutput: cfg.Logging.Format == "json",
		Output:     getOutput(cfg.Logging.OutputPath),
	}

	return NewWithOptions(opts)
}

// NewWithOptions creates a new logger with the given options
func NewWithOptions(opts *Options) *Logger {
	var handler slog.Handler

	handlerOpts := &slog.HandlerOptions{
		Level:     opts.Level,
		AddSource: opts.AddSource,
	}

	if opts.JSONOutput {
		handler = slog.NewJSONHandler(opts.Output, handlerOpts)
	} else {
		handler = slog.NewTextHandler(opts.Output, handlerOpts)
	}

	return &Logger{
		Logger: slog.New(handler),
	}
}

// WithContext adds logger to the context
func (l *Logger) WithContext(ctx context.Context) context.Context {
	return context.WithValue(ctx, LoggerKey{}, l)
}

// FromContext retrieves logger from context
func FromContext(ctx context.Context) *Logger {
	if l, ok := ctx.Value(LoggerKey{}).(*Logger); ok {
		return l
	}
	return &Logger{Logger: slog.Default()}
}

// WithFields adds structured fields to the logger
func (l *Logger) WithFields(fields map[string]interface{}) *Logger {
	attrs := make([]any, 0, len(fields)*2)
	for k, v := range fields {
		attrs = append(attrs, k, v)
	}
	return &Logger{Logger: l.Logger.With(attrs...)}
}

// getLevelFromConfig returns the appropriate log level from config
func getLevelFromConfig(cfg *config.Config) slog.Level {
	switch cfg.Logging.Level {
	case "debug":
		return slog.LevelDebug
	case "info":
		return slog.LevelInfo
	case "warn":
		return slog.LevelWarn
	case "error":
		return slog.LevelError
	default:
		return slog.LevelInfo
	}
}

// getOutput returns the appropriate writer for the log output
func getOutput(outputPath string) io.Writer {
	switch outputPath {
	case "stdout":
		return os.Stdout
	case "stderr":
		return os.Stderr
	default:
		// If it's a file path, attempt to open it
		file, err := os.OpenFile(outputPath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0666)
		if err != nil {
			// Fall back to stdout if we can't open the file
			return os.Stdout
		}
		return file
	}
}
