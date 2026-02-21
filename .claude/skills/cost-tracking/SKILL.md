# Cost Tracking

Track and query LLM API costs across all conversations.

## What it does

Automatically records API usage costs for every agent interaction and provides tools to query:
- Costs per day
- Costs per LLM model
- Costs per group/conversation
- Total costs across all groups

## Installation

This skill is applied automatically and requires no setup. Costs are tracked automatically starting from the moment you apply this skill.

## Usage

From any conversation, you can ask:
- "What did I spend on API costs today?"
- "Show me costs for this week"
- "How much have I spent on Claude Sonnet vs Opus?"
- "What are my total costs this month?"

The agent will use the `mcp__cost_tracking__*` tools to query the database and format the results for you.

## Available Tools

### `mcp__cost_tracking__get_costs_by_day`
Get cost breakdown by day and model.

Parameters:
- `start_date` (optional): Start date in YYYY-MM-DD format (defaults to beginning of time)
- `end_date` (optional): End date in YYYY-MM-DD format (defaults to today)

### `mcp__cost_tracking__get_costs_by_group`
Get costs for a specific group/conversation.

Parameters:
- `group_folder`: The group folder name (e.g., "main", "family-chat")
- `start_date` (optional): Start date in YYYY-MM-DD format
- `end_date` (optional): End date in YYYY-MM-DD format

### `mcp__cost_tracking__get_total_costs`
Get total costs across all groups.

Parameters:
- `start_date` (optional): Start date in YYYY-MM-DD format
- `end_date` (optional): End date in YYYY-MM-DD format

## Data Stored

For each API call:
- Chat/group JID
- Group folder name
- Timestamp
- Model name
- Input tokens
- Output tokens
- Cost in USD
- Duration (milliseconds)
- Number of turns
- Session ID

## Privacy

Cost data is stored locally in the SQLite database at `store/messages.db` in the `api_costs` table. No data is sent anywhere.
