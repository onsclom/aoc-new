#!/bin/bash

# Check if a source file is provided
if [ $# -eq 0 ]; then
    echo "Usage: $0 <source_file.c>"
    exit 1
fi

SOURCE_FILE="$1"
EXECUTABLE="${SOURCE_FILE%.c}"

# Check if source file exists
if [ ! -f "$SOURCE_FILE" ]; then
    echo "Error: Source file '$SOURCE_FILE' not found"
    exit 1
fi

# Build the C source file
echo "Building $SOURCE_FILE..."
cc -o "$EXECUTABLE" -Wall -Wno-unused -std=c99 "$SOURCE_FILE"

# Check if compilation was successful
if [ $? -eq 0 ]; then
    echo "Build successful. Running $EXECUTABLE..."
    ./"$EXECUTABLE"
else
    echo "Build failed"
    exit 1
fi
