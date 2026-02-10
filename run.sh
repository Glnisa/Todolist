#!/bin/bash

# Nihilist Penguin Todo List - Startup Script

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}Starting Nihilist Penguin Todo List...${NC}"

# 1. Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo -e "${RED}Error: MongoDB is not running.${NC}"
    echo -e "Please start it with: ${BLUE}brew services start mongodb-community${NC}"
    exit 1
fi
echo -e "${GREEN}✓ MongoDB is running${NC}"

# 2. Find compatible Java version (17, 21, or 22)
if command -v /usr/libexec/java_home > /dev/null; then
    # Try finding 22, then 21, then 17
    JAVA_17_PLUS=$(/usr/libexec/java_home -v 22 2>/dev/null || /usr/libexec/java_home -v 21 2>/dev/null || /usr/libexec/java_home -v 17 2>/dev/null)
    if [ ! -z "$JAVA_17_PLUS" ]; then
        export JAVA_HOME="$JAVA_17_PLUS"
        echo -e "${GREEN}✓ Using Java at $JAVA_HOME${NC}"
    fi
fi

# 3. Start Backend in background
echo -e "${BLUE}Starting Backend on http://localhost:8080...${NC}"
cd backend
# Prefer system 'mvn' over './mvnw' since the wrapper in this project seems broken
if command -v mvn > /dev/null; then
    mvn spring-boot:run > ../backend.log 2>&1 &
elif [ -f "./mvnw" ]; then
    ./mvnw spring-boot:run > ../backend.log 2>&1 &
else
    echo -e "${RED}Error: Neither 'mvn' nor './mvnw' found.${NC}"
    exit 1
fi
BACKEND_PID=$!
cd ..

# 4. Start Frontend in background
echo -e "${BLUE}Starting Frontend on http://localhost:3000...${NC}"
cd frontend
python3 -m http.server 3000 > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

echo -e "${GREEN}🚀 Application is running!${NC}"
echo -e "Frontend: http://localhost:3000"
echo -e "Backend:  http://localhost:8080"
echo -e ""
echo -e "Press ${RED}Ctrl+C${NC} to stop both services."

# Trap Ctrl+C to kill background processes
cleanup() {
    echo -e "\n${RED}Stopping services...${NC}"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit
}

trap cleanup SIGINT

# Wait for background processes
wait
