#!/bin/bash

# Load environment variables from .env file (ignore comments and empty lines)
export $(grep -v '^#' /root/Crypto-Wallet/backend/.env | grep -v '^$' | sed 's/#.*//' | xargs)

# Start the backend server
cd /root/Crypto-Wallet/backend
node src/server.js
