CC      := gcc
CFLAGS  := -std=c11 -Wall -Wextra -O2
TARGET  := traffic_apsp
SRC     := traffic_apsp.c

.PHONY: all test clean

all: $(TARGET)

$(TARGET): $(SRC)
	$(CC) $(CFLAGS) -o $(TARGET) $(SRC)

test: $(TARGET)
	@echo "============================================================"
	@echo "TEST 1: tests/normal.txt"
	@echo "============================================================"
	@./$(TARGET) < tests/normal.txt
	@echo ""
	@echo "============================================================"
	@echo "TEST 2: tests/dead_end.txt"
	@echo "============================================================"
	@./$(TARGET) < tests/dead_end.txt
	@echo ""
	@echo "============================================================"
	@echo "TEST 3: tests/negative_cycle.txt"
	@echo "============================================================"
	@./$(TARGET) < tests/negative_cycle.txt

clean:
	rm -f $(TARGET) $(TARGET).exe
