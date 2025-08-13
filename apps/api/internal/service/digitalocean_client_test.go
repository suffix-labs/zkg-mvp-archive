package service

import (
	"context"
	"testing"

	"github.com/zkgenomics/zkgenomics-api/internal/config"
	"github.com/zkgenomics/zkgenomics-api/internal/logger"
)

func TestDigitalOceanClient_NewClient(t *testing.T) {
	cfg := &config.Config{}
	log := logger.New(cfg)

	client := NewDigitalOceanClient(
		"test-access-key",
		"https://test-agent.agents.do-ai.run",
		log,
	)

	if client == nil {
		t.Fatal("Expected client to be created, got nil")
	}

	if !client.IsConfigured() {
		t.Error("Expected client to be configured")
	}

	info := client.GetAgentInfo()
	if info["agent_endpoint"] != "https://test-agent.agents.do-ai.run" {
		t.Errorf("Expected agent_endpoint to be 'https://test-agent.agents.do-ai.run', got '%s'", info["agent_endpoint"])
	}

	if info["configured"] != "true" {
		t.Errorf("Expected configured to be 'true', got '%s'", info["configured"])
	}
}

func TestDigitalOceanClient_NotConfigured(t *testing.T) {
	cfg := &config.Config{}
	log := logger.New(cfg)

	client := NewDigitalOceanClient(
		"", // Empty access key
		"https://test-agent.agents.do-ai.run",
		log,
	)

	if client.IsConfigured() {
		t.Error("Expected client to not be configured with empty access key")
	}

	info := client.GetAgentInfo()
	if info["configured"] != "false" {
		t.Errorf("Expected configured to be 'false', got '%s'", info["configured"])
	}
}

// TestDigitalOceanClient_HealthCheck tests the health check functionality
// Note: This test requires actual DO credentials and agent, so it's skipped by default
func TestDigitalOceanClient_HealthCheck(t *testing.T) {
	t.Skip("Skipping health check test - requires actual Digital Ocean credentials")

	cfg := &config.Config{}
	log := logger.New(cfg)

	// This would require real credentials
	client := NewDigitalOceanClient(
		"real-access-key",
		"https://real-agent.agents.do-ai.run",
		log,
	)

	ctx := context.Background()
	err := client.HealthCheck(ctx)
	if err != nil {
		t.Errorf("Health check failed: %v", err)
	}
}
