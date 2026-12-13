---
title: HELIX Origin — System Status & Live CI
description: Real-time Cloudflare domain & edge health and live GitHub Actions CI workflow status across HELIX Origin projects.
permalink: /status/
layout: default
modal: false

hero:
  eyebrow: HELIX Origin • Infrastructure & CI Telemetry
  title: System Status &amp; Live CI
  lead: Real-time Cloudflare edge health checks for `*.helix-origin.club` endpoints and live GitHub Actions workflow runs across CI, Multi-OS Releases, and Documentation builds.
  sync_text: Loading live status...
  kpis: status
  actions:
    - label: ← Back to Portal
      url: /
      style: primary
    - label: Raw Edge Health Worker
      url: https://health.helix-origin.club/

blocks:
  - type: table
    id: domain-health
    title: Domain &amp; Edge Health (*.helix-origin.club)
    subtitle: Powered live by the `helix-health` Cloudflare Worker.
    subtitle_id: domain-health-sub
    action:
      label: Open Full Status Dashboard
      url: https://health.helix-origin.club/
    columns: [Site, Host, Status, HTTP, Edge Latency]
    tbody_id: domain-health-tbody
    loading_text: Loading Cloudflare Worker health status...
  - type: table
    id: ci-status
    title: Live CI &amp; Workflow Status
    subtitle: Real-time latest GitHub Actions runs across CI, Multi-OS Releases, and Documentation builds.
    columns: [Repository, Workflow, Status, Ref / Commit, Duration, Updated]
    tbody_id: ci-tbody
    loading_text: Loading live workflow status...
---
