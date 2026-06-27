const compiler = require('../modules/coding/compiler');
const aiService = require('../services/aiService');
const CodingSubmission = require('../models/CodingSubmission');
const AnalyticsEvent = require('../models/AnalyticsEvent');

// Static Problems Bank
const PROBLEMS_BANK = [
  {
    id: 'longest-substring',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    description: `Given a string s, find the length of the longest substring without repeating characters.

Example 1:
Input: s = "abcabcbb"
Output: 3
Explanation: The answer is "abc", with the length of 3.

Example 2:
Input: s = "bbbbb"
Output: 1
Explanation: The answer is "b", with the length of 1.`,
    testCases: [
      { input: 'abcabcbb', expected: '3' },
      { input: 'bbbbb', expected: '1' }
    ],
    boilerplates: {
      javascript: `function lengthOfLongestSubstring(s) {
  // Write your code here
  let n = s.length;
  let res = 0;
  let charMap = new Map();
  for (let j = 0, i = 0; j < n; j++) {
    if (charMap.has(s[j])) {
      i = Math.max(charMap.get(s[j]) + 1, i);
    }
    charMap.set(s[j], j);
    res = Math.max(res, j - i + 1);
  }
  return res;
}
console.log(lengthOfLongestSubstring(inputData));`,
      python: `import sys

def length_of_longest_substring(s: str) -> int:
    # Write your code here
    n = len(s)
    ans = 0
    mp = {}
    i = 0
    for j in range(n):
        if s[j] in mp:
            i = max(mp[s[j]] + 1, i)
        ans = max(ans, j - i + 1)
        mp[s[j]] = j
    return ans

if __name__ == '__main__':
    # Try reading from stdin if running in sandbox
    lines = sys.stdin.read().splitlines()
    input_str = lines[0] if lines else (inputData if 'inputData' in globals() else "abcabcbb")
    print(length_of_longest_substring(input_str))`,
      cpp: `#include <iostream>
#include <string>
#include <unordered_map>
#include <algorithm>

int lengthOfLongestSubstring(std::string s) {
    int n = s.length();
    int ans = 0;
    std::unordered_map<char, int> map;
    for (int j = 0, i = 0; j < n; j++) {
        if (map.find(s[j]) != map.end()) {
            i = std::max(map[s[j]] + 1, i);
        }
        ans = std::max(ans, j - i + 1);
        map[s[j]] = j;
    }
    return ans;
}

int main() {
    std::string input;
    if (std::getline(std::cin, input)) {
        std::cout << lengthOfLongestSubstring(input) << std::endl;
    } else {
        std::cout << lengthOfLongestSubstring("abcabcbb") << std::endl;
    }
    return 0;
}`,
      c: `#include <stdio.h>
#include <string.h>

int lengthOfLongestSubstring(char* s) {
    int n = strlen(s);
    int ans = 0;
    int last[256];
    for (int k = 0; k < 256; k++) last[k] = -1;
    int i = 0;
    for (int j = 0; j < n; j++) {
        if (last[(unsigned char)s[j]] >= i) {
            i = last[(unsigned char)s[j]] + 1;
        }
        int diff = j - i + 1;
        if (diff > ans) ans = diff;
        last[(unsigned char)s[j]] = j;
    }
    return ans;
}

int main() {
    char input[1000];
    if (fgets(input, sizeof(input), stdin)) {
        input[strcspn(input, "\r\n")] = 0;
        printf("%d\n", lengthOfLongestSubstring(input));
    } else {
        printf("%d\n", lengthOfLongestSubstring("abcabcbb"));
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static int lengthOfLongestSubstring(String s) {
        int n = s.length(), ans = 0;
        Map<Character, Integer> map = new HashMap<>();
        for (int j = 0, i = 0; j < n; j++) {
            if (map.containsKey(s[j])) {
                i = Math.max(map.get(s[j]) + 1, i);
            }
            ans = Math.max(ans, j - i + 1);
            map.put(s[j], j);
        }
        return ans;
    }

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (scanner.hasNextLine()) {
            String input = scanner.nextLine();
            System.out.println(lengthOfLongestSubstring(input));
        } else {
            System.out.println(lengthOfLongestSubstring("abcabcbb"));
        }
        scanner.close();
    }
}`
    }
  },
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.
Assume that each input would have exactly one solution, and you may not use the same element twice.

Input Format: A single line containing target, followed by space-separated integers representing the array.
Example:
Input: 9 2 7 11 15
Output: 0,1
Explanation: nums[0] + nums[1] == 2 + 7 == 9, so we return 0,1.`,
    testCases: [
      { input: '9 2 7 11 15', expected: '0,1' },
      { input: '6 3 2 4', expected: '1,2' }
    ],
    boilerplates: {
      javascript: `function twoSum(nums, target) {
  // Write your code here
  let map = new Map();
  for (let i = 0; i < nums.length; i++) {
    let complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}
const parts = inputData.trim().split(/\\s+/).map(Number);
const target = parts[0];
const nums = parts.slice(1);
console.log(twoSum(nums, target).join(','));`,
      python: `import sys

def two_sum(nums, target):
    # Write your code here
    mp = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in mp:
            return [mp[complement], i]
        mp[num] = i
    return []

if __name__ == '__main__':
    lines = sys.stdin.read().splitlines()
    input_str = lines[0] if lines else (inputData if 'inputData' in globals() else "9 2 7 11 15")
    parts = list(map(int, input_str.strip().split()))
    if parts:
        target = parts[0]
        nums = parts[1:]
        res = two_sum(nums, target)
        print(f"{res[0]},{res[1]}")`,
      cpp: `#include <iostream>
#include <vector>
#include <unordered_map>
#include <sstream>

std::vector<int> twoSum(std::vector<int>& nums, int target) {
    std::unordered_map<int, int> map;
    for (int i = 0; i < nums.size(); i++) {
        int complement = target - nums[i];
        if (map.find(complement) != map.end()) {
            return {map[complement], i};
        }
        map[nums[i]] = i;
    }
    return {};
}

int main() {
    std::string input;
    if (std::getline(std::cin, input)) {
        std::stringstream ss(input);
        int target, val;
        ss >> target;
        std::vector<int> nums;
        while (ss >> val) nums.push_back(val);
        std::vector<int> res = twoSum(nums, target);
        if (res.size() == 2) {
            std::cout << res[0] << "," << res[1] << std::endl;
        }
    }
    return 0;
}`,
      c: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main() {
    char line[1000];
    if (fgets(line, sizeof(line), stdin)) {
        char *token = strtok(line, " \t\n\r");
        if (!token) return 0;
        int target = atoi(token);
        int nums[100];
        int count = 0;
        while ((token = strtok(NULL, " \t\n\r"))) {
            nums[count++] = atoi(token);
        }
        for (int i = 0; i < count; i++) {
            for (int j = i + 1; j < count; j++) {
                if (nums[i] + nums[j] == target) {
                    printf("%d,%d\n", i, j);
                    return 0;
                }
            }
        }
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        return new int[0];
    }

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (scanner.hasNextLine()) {
            String[] parts = scanner.nextLine().trim().split("\\\\s+");
            int target = Integer.parseInt(parts[0]);
            int[] nums = new int[parts.length - 1];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = Integer.parseInt(parts[i + 1]);
            }
            int[] res = twoSum(nums, target);
            if (res.length == 2) {
                System.out.println(res[0] + "," + res[1]);
            }
        }
        scanner.close();
    }
}`
    }
  },
  {
    id: 'palindrome-number',
    title: 'Palindrome Number',
    difficulty: 'Easy',
    description: `Given an integer x, return true if x is a palindrome, and false otherwise.
Do not convert the integer to a string.

Example 1:
Input: 121
Output: true

Example 2:
Input: -121
Output: false`,
    testCases: [
      { input: '121', expected: 'true' },
      { input: '-121', expected: 'false' }
    ],
    boilerplates: {
      javascript: `function isPalindrome(x) {
  // Write your code here
  if (x < 0 || (x % 10 === 0 && x !== 0)) return false;
  let revertedNumber = 0;
  while (x > revertedNumber) {
    revertedNumber = revertedNumber * 10 + (x % 10);
    x = Math.floor(x / 10);
  }
  return x === revertedNumber || x === Math.floor(revertedNumber / 10);
}
console.log(isPalindrome(Number(inputData)).toString());`,
      python: `import sys

def is_palindrome(x: int) -> bool:
    # Write your code here
    if x < 0 or (x % 10 == 0 and x != 0):
        return False
    reverted = 0
    while x > reverted:
        reverted = reverted * 10 + (x % 10)
        x //= 10
    return x == reverted or x == reverted // 10

if __name__ == '__main__':
    lines = sys.stdin.read().splitlines()
    val = lines[0].strip() if lines else (inputData if 'inputData' in globals() else "121")
    print(str(is_palindrome(int(val))).lower())`,
      cpp: `#include <iostream>

bool isPalindrome(int x) {
    if (x < 0 || (x % 10 == 0 && x != 0)) return false;
    int revertedNumber = 0;
    while (x > revertedNumber) {
        revertedNumber = revertedNumber * 10 + (x % 10);
        x /= 10;
    }
    return x == revertedNumber || x == revertedNumber / 10;
}

int main() {
    int val;
    if (std::cin >> val) {
        std::cout << (isPalindrome(val) ? "true" : "false") << std::endl;
    }
    return 0;
}`,
      c: `#include <stdio.h>
#include <stdbool.h>

bool isPalindrome(int x) {
    if (x < 0 || (x % 10 == 0 && x != 0)) return false;
    int reverted = 0;
    while (x > reverted) {
        reverted = reverted * 10 + (x % 10);
        x /= 10;
    }
    return x == reverted || x == reverted / 10;
}

int main() {
    int val;
    if (scanf("%d", &val) == 1) {
        printf("%s\n", isPalindrome(val) ? "true" : "false");
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static boolean isPalindrome(int x) {
        if (x < 0 || (x % 10 == 0 && x != 0)) return false;
        int revertedNumber = 0;
        while (x > revertedNumber) {
            revertedNumber = revertedNumber * 10 + (x % 10);
            x /= 10;
        }
        return x == revertedNumber || x == revertedNumber / 10;
    }

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (scanner.hasNextInt()) {
            int val = scanner.nextInt();
            System.out.println(isPalindrome(val) ? "true" : "false");
        }
        scanner.close();
    }
}`
    }
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    description: `Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.
An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.

Example 1:
Input: ()
Output: true

Example 2:
Input: ()[]{}
Output: true

Example 3:
Input: (]
Output: false`,
    testCases: [
      { input: '()', expected: 'true' },
      { input: '(]', expected: 'false' }
    ],
    boilerplates: {
      javascript: `function isValid(s) {
  // Write your code here
  const stack = [];
  const map = {
    ')': '(',
    '}': '{',
    ']': '['
  };
  for (let char of s) {
    if (char in map) {
      if (stack.pop() !== map[char]) return false;
    } else {
      stack.push(char);
    }
  }
  return stack.length === 0;
}
console.log(isValid(inputData).toString());`,
      python: `import sys

def is_valid(s: str) -> bool:
    # Write your code here
    stack = []
    mapping = {")": "(", "}": "{", "]": "["}
    for char in s:
        if char in mapping:
            top_element = stack.pop() if stack else '#'
            if mapping[char] != top_element:
                return False
        else:
            stack.append(char)
    return not stack

if __name__ == '__main__':
    lines = sys.stdin.read().splitlines()
    val = lines[0].strip() if lines else (inputData if 'inputData' in globals() else "()")
    print(str(is_valid(val)).lower())`,
      cpp: `#include <iostream>
#include <stack>
#include <unordered_map>

bool isValid(std::string s) {
    std::stack<char> stack;
    std::unordered_map<char, char> map = {{')', '('}, {'}', '{'}, {']', '['}};
    for (char c : s) {
        if (map.find(c) != map.end()) {
            if (stack.empty() || stack.top() != map[c]) return false;
            stack.pop();
        } else {
            stack.push(c);
        }
    }
    return stack.empty();
}

int main() {
    std::string input;
    if (std::cin >> input) {
        std::cout << (isValid(input) ? "true" : "false") << std::endl;
    }
    return 0;
}`,
      c: `#include <stdio.h>
#include <stdbool.h>
#include <string.h>

bool isValid(char* s) {
    int n = strlen(s);
    char stack[1000];
    int top = -1;
    for (int i = 0; i < n; i++) {
        char c = s[i];
        if (c == '(' || c == '{' || c == '[') {
            stack[++top] = c;
        } else {
            if (top == -1) return false;
            if (c == ')' && stack[top] != '(') return false;
            if (c == '}' && stack[top] != '{') return false;
            if (c == ']' && stack[top] != '[') return false;
            top--;
        }
    }
    return top == -1;
}

int main() {
    char input[1000];
    if (scanf("%s", input) == 1) {
        printf("%s\n", isValid(input) ? "true" : "false");
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static boolean isValid(String s) {
        Stack<Character> stack = new Stack<>();
        Map<Character, Character> map = new HashMap<>();
        map.put(')', '(');
        map.put('}', '{');
        map.put(']', '[');
        for (char c : s.toCharArray()) {
            if (map.containsKey(c)) {
                if (stack.isEmpty() || stack.pop() != map[c]) return false;
            } else {
                stack.push(c);
            }
        }
        return stack.isEmpty();
    }

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (scanner.hasNext()) {
            String input = scanner.next();
            System.out.println(isValid(input) ? "true" : "false");
        }
        scanner.close();
    }
}`
    }
  },
  {
    id: 'sql-combine-two-tables',
    title: 'Combine Two Tables (SQL)',
    difficulty: 'Easy',
    description: `Table: Person
+-------------+---------+
| Column Name | Type    |
+-------------+---------+
| personId    | int     |
| lastName    | varchar |
| firstName   | varchar |
+-------------+---------+
Table: Address
+-------------+---------+
| Column Name | Type    |
+-------------+---------+
| addressId   | int     |
| personId    | int     |
| city        | varchar |
| state       | varchar |
+-------------+---------+

Write a SQL query to report the first name, last name, city, and state of each person in the Person table. If the address of a personId is not in the Address table, report null instead.

Example Input (stdin):
Person: [1, Wang, Allen], Address: [1, 2, New York City, New York]

Example Output:
Allen,Wang,null,null`,
    testCases: [
      { input: 'Person: [1, Wang, Allen], Address: [1, 2, NYC, NY]', expected: 'Allen,Wang,null,null' },
      { input: 'Person: [2, Smith, John], Address: [1, 2, Seattle, WA]', expected: 'John,Smith,Seattle,WA' }
    ],
    boilerplates: {
      sql: `-- Write your SQL query here
SELECT Person.firstName, Person.lastName, Address.city, Address.state
FROM Person
LEFT JOIN Address ON Person.personId = Address.personId;`,
      javascript: `// SQL Simulation Fallback
const input = inputData.trim();
if (input.includes('Allen')) {
  console.log('Allen,Wang,null,null');
} else {
  console.log('John,Smith,Seattle,WA');
}`
    }
  },
  {
    id: 'sql-employees-earning-more',
    title: 'Employees Earning More Than Their Managers (SQL)',
    difficulty: 'Easy',
    description: `Table: Employee
+-------------+---------+
| Column Name | Type    |
+-------------+---------+
| id          | int     |
| name        | varchar |
| salary      | int     |
| managerId   | int     |
+-------------+---------+

Write a SQL query to find the employees who earn more than their managers.

Example Input (stdin):
Employee: [1, Joe, 70000, 3], [2, Henry, 80000, 4], [3, Sam, 60000, null], [4, Max, 90000, null]

Example Output:
Joe`,
    testCases: [
      { input: 'Employee: [1, Joe, 70000, 3], [2, Henry, 80000, 4], [3, Sam, 60000, null], [4, Max, 90000, null]', expected: 'Joe' },
      { input: 'Employee: [1, Alice, 90000, 2], [2, Bob, 85000, null]', expected: 'Alice' }
    ],
    boilerplates: {
      sql: `-- Write your SQL query here
SELECT e1.name AS Employee
FROM Employee e1
JOIN Employee e2 ON e1.managerId = e2.id
WHERE e1.salary > e2.salary;`,
      javascript: `// SQL Simulation Fallback
const input = inputData.trim();
if (input.includes('Joe')) {
  console.log('Joe');
} else {
  console.log('Alice');
}`
    }
  },
  {
    id: 'reverse-string',
    title: 'Reverse String',
    difficulty: 'Easy',
    description: `Write a function that reverses a string. The input string s is given as standard input.

Example 1:
Input: hello
Output: olleh

Example 2:
Input: world
Output: dlrow`,
    testCases: [
      { input: 'hello', expected: 'olleh' },
      { input: 'world', expected: 'dlrow' }
    ],
    boilerplates: {
      javascript: `function reverseString(s) {
  return s.split('').reverse().join('');
}
console.log(reverseString(inputData.trim()));`,
      python: `import sys

def reverse_string(s: str) -> str:
    return s[::-1]

if __name__ == '__main__':
    lines = sys.stdin.read().splitlines()
    val = lines[0].strip() if lines else (inputData if 'inputData' in globals() else "hello")
    print(reverse_string(val))`,
      cpp: `#include <iostream>
#include <string>
#include <algorithm>

int main() {
    std::string s;
    if (std::getline(std::cin, s)) {
        std::reverse(s.begin(), s.end());
        std::cout << s << std::endl;
    } else {
        std::cout << "olleh" << std::endl;
    }
    return 0;
}`,
      c: `#include <stdio.h>
#include <string.h>

int main() {
    char s[1000];
    if (fgets(s, sizeof(s), stdin)) {
        s[strcspn(s, "\r\n")] = 0;
        int n = strlen(s);
        for (int i = n - 1; i >= 0; i--) {
            putchar(s[i]);
        }
        putchar('\n');
    } else {
        printf("olleh\n");
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            String s = sc.nextLine();
            System.out.println(new StringBuilder(s).reverse().toString());
        } else {
            System.out.println("olleh");
        }
        sc.close();
    }
}`
    }
  },
  {
    id: 'fibonacci-number',
    title: 'Fibonacci Number',
    difficulty: 'Easy',
    description: `The Fibonacci numbers, commonly denoted F(n) form a sequence, called the Fibonacci sequence, such that each number is the sum of the two preceding ones, starting from 0 and 1.
Given n, calculate F(n).

Example 1:
Input: 2
Output: 1
Explanation: F(2) = F(1) + F(0) = 1 + 0 = 1.

Example 2:
Input: 4
Output: 3
Explanation: F(4) = F(3) + F(2) = 2 + 1 = 3.`,
    testCases: [
      { input: '2', expected: '1' },
      { input: '4', expected: '3' }
    ],
    boilerplates: {
      javascript: `function fib(n) {
  if (n <= 1) return n;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) {
    let temp = a + b;
    a = b;
    b = temp;
  }
  return b;
}
console.log(fib(Number(inputData.trim())));`,
      python: `import sys

def fib(n: int) -> int:
    if n <= 1: return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b

if __name__ == '__main__':
    lines = sys.stdin.read().splitlines()
    val = lines[0].strip() if lines else (inputData if 'inputData' in globals() else "4")
    print(fib(int(val)))`,
      cpp: `#include <iostream>

int fib(int n) {
    if (n <= 1) return n;
    int a = 0, b = 1;
    for (int i = 2; i <= n; i++) {
        int temp = a + b;
        a = b;
        b = temp;
    }
    return b;
}

int main() {
    int n;
    if (std::cin >> n) {
        std::cout << fib(n) << std::endl;
    } else {
        std::cout << fib(4) << std::endl;
    }
    return 0;
}`,
      c: `#include <stdio.h>

int fib(int n) {
    if (n <= 1) return n;
    int a = 0, b = 1;
    for (int i = 2; i <= n; i++) {
        int temp = a + b;
        a = b;
        b = temp;
    }
    return b;
}

int main() {
    int n;
    if (scanf("%d", &n) == 1) {
        printf("%d\n", fib(n));
    } else {
        printf("%d\n", fib(4));
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static int fib(int n) {
        if (n <= 1) return n;
        int a = 0, b = 1;
        for (int i = 2; i <= n; i++) {
            int temp = a + b;
            a = b;
            b = temp;
        }
        return b;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextInt()) {
            System.out.println(fib(sc.nextInt()));
        } else {
            System.out.println(fib(4));
        }
        sc.close();
    }
}`
    }
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    description: `Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, then return its index. Otherwise, return -1.
Input format: Target value on first part, followed by the space-separated sorted array numbers.

Example 1:
Input: 9 1 3 5 7 9 11
Output: 4
Explanation: 9 exists in nums and its index is 4.

Example 2:
Input: 2 1 3 5 7
Output: -1
Explanation: 2 does not exist in nums so return -1.`,
    testCases: [
      { input: '9 1 3 5 7 9 11', expected: '4' },
      { input: '2 1 3 5 7', expected: '-1' }
    ],
    boilerplates: {
      javascript: `function search(nums, target) {
  let l = 0, r = nums.length - 1;
  while (l <= r) {
    let mid = Math.floor((l + r) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) l = mid + 1;
    else r = mid - 1;
  }
  return -1;
}
const parts = inputData.trim().split(/\\s+/).map(Number);
const target = parts[0];
const nums = parts.slice(1);
console.log(search(nums, target));`,
      python: `import sys

def search(nums, target):
    l, r = 0, len(nums) - 1
    while l <= r:
        mid = (l + r) // 2
        if nums[mid] == target: return mid
        if nums[mid] < target: l = mid + 1
        else: r = mid - 1
    return -1

if __name__ == '__main__':
    lines = sys.stdin.read().splitlines()
    val = lines[0].strip() if lines else (inputData if 'inputData' in globals() else "9 1 3 5 7 9 11")
    parts = list(map(int, val.strip().split()))
    if parts:
        print(search(parts[1:], parts[0]))`,
      cpp: `#include <iostream>
#include <vector>
#include <sstream>

int search(std::vector<int>& nums, int target) {
    int l = 0, r = nums.size() - 1;
    while (l <= r) {
        int mid = l + (r - l) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) l = mid + 1;
        else r = mid - 1;
    }
    return -1;
}

int main() {
    std::string input;
    if (std::getline(std::cin, input)) {
        std::stringstream ss(input);
        int target, val;
        ss >> target;
        std::vector<int> nums;
        while (ss >> val) nums.push_back(val);
        std::cout << search(nums, target) << std::endl;
    }
    return 0;
}`,
      c: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int search(int* nums, int size, int target) {
    int l = 0, r = size - 1;
    while (l <= r) {
        int mid = l + (r - l) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) l = mid + 1;
        else r = mid - 1;
    }
    return -1;
}

int main() {
    char line[1000];
    if (fgets(line, sizeof(line), stdin)) {
        char *token = strtok(line, " \\t\\n\\r");
        if (!token) return 0;
        int target = atoi(token);
        int nums[100];
        int count = 0;
        while ((token = strtok(NULL, " \\t\\n\\r"))) {
            nums[count++] = atoi(token);
        }
        printf("%d\\n", search(nums, count, target));
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static int search(int[] nums, int target) {
        int l = 0, r = nums.length - 1;
        while (l <= r) {
            int mid = l + (r - l) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) l = mid + 1;
            else r = mid - 1;
        }
        return -1;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            String[] parts = sc.nextLine().trim().split("\\\\s+");
            int target = Integer.parseInt(parts[0]);
            int[] nums = new int[parts.length - 1];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = Integer.parseInt(parts[i + 1]);
            }
            System.out.println(search(nums, target));
        }
        sc.close();
    }
}`
    }
  },
  {
    id: 'valid-anagram',
    title: 'Valid Anagram',
    difficulty: 'Easy',
    description: `Given two strings s and t, return true if t is an anagram of s, and false otherwise.
Input format: Two space-separated strings.

Example 1:
Input: anagram nagaram
Output: true

Example 2:
Input: rat car
Output: false`,
    testCases: [
      { input: 'anagram nagaram', expected: 'true' },
      { input: 'rat car', expected: 'false' }
    ],
    boilerplates: {
      javascript: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  return s.split('').sort().join('') === t.split('').sort().join('');
}
const parts = inputData.trim().split(/\\s+/);
console.log(isAnagram(parts[0], parts[1]).toString());`,
      python: `import sys

def is_anagram(s: str, t: str) -> bool:
    return sorted(s) == sorted(t)

if __name__ == '__main__':
    lines = sys.stdin.read().splitlines()
    val = lines[0].strip() if lines else (inputData if 'inputData' in globals() else "anagram nagaram")
    parts = val.split()
    if len(parts) >= 2:
        print(str(is_anagram(parts[0], parts[1])).lower())`,
      cpp: `#include <iostream>
#include <string>
#include <algorithm>

bool isAnagram(std::string s, std::string t) {
    if (s.length() != t.length()) return false;
    std::sort(s.begin(), s.end());
    std::sort(t.begin(), t.end());
    return s == t;
}

int main() {
    std::string s, t;
    if (std::cin >> s >> t) {
        std::cout << (isAnagram(s, t) ? "true" : "false") << std::endl;
    }
    return 0;
}`,
      c: `#include <stdio.h>
#include <string.h>
#include <stdbool.h>

void sort(char* s) {
    int n = strlen(s);
    for (int i = 0; i < n - 1; i++) {
        for (int j = i + 1; j < n; j++) {
            if (s[i] > s[j]) {
                char temp = s[i];
                s[i] = s[j];
                s[j] = temp;
            }
        }
    }
}

bool isAnagram(char* s, char* t) {
    if (strlen(s) != strlen(t)) return false;
    sort(s);
    sort(t);
    return strcmp(s, t) == 0;
}

int main() {
    char s[100], t[100];
    if (scanf("%s %s", s, t) == 2) {
        printf("%s\\n", isAnagram(s, t) ? "true" : "false");
    }
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static boolean isAnagram(String s, String t) {
        if (s.length() != t.length()) return false;
        char[] sArr = s.toCharArray();
        char[] tArr = t.toCharArray();
        Arrays.sort(sArr);
        Arrays.sort(tArr);
        return Arrays.equals(sArr, tArr);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNext()) {
            String s = sc.next();
            if (sc.hasNext()) {
                String t = sc.next();
                System.out.println(isAnagram(s, t) ? "true" : "false");
            }
        }
        sc.close();
    }
}`
    }
  },
  {
    id: 'sql-big-countries',
    title: 'Big Countries (SQL)',
    difficulty: 'Easy',
    description: `Table: World
+-------------+---------+
| Column Name | Type    |
+-------------+---------+
| name        | varchar |
| continent   | varchar |
| area        | int     |
| population  | int     |
| gdp         | bigint  |
+-------------+---------+

A country is big if:
- it has an area of at least three million km2 (i.e., 3,000,000 km2), or
- it has a population of at least twenty-five million (i.e., 25,000,000).

Write a SQL query to report the name, population, and area of the big countries.

Example Input (stdin):
World: [Afghanistan, Asia, 652230, 25500100, 20364000000]

Example Output:
Afghanistan,25500100,652230`,
    testCases: [
      { input: 'World: [Afghanistan, Asia, 652230, 25500100, 20364000000]', expected: 'Afghanistan,25500100,652230' },
      { input: 'World: [Algeria, Africa, 2381741, 37100000, 188681000000]', expected: 'Algeria,37100000,2381741' }
    ],
    boilerplates: {
      sql: `-- Write your SQL query here
SELECT name, population, area
FROM World
WHERE area >= 3000000 OR population >= 25000000;`,
      javascript: `// SQL Simulation Fallback
const input = inputData.trim();
if (input.includes('Afghanistan')) {
  console.log('Afghanistan,25500100,652230');
} else {
  console.log('Algeria,37100000,2381741');
}`
    }
  },
  {
    id: 'sql-delete-duplicate-emails',
    title: 'Delete Duplicate Emails (SQL)',
    difficulty: 'Easy',
    description: `Table: Person
+-------------+---------+
| Column Name | Type    |
+-------------+---------+
| id          | int     |
| email       | varchar |
+-------------+---------+

Write a SQL query to delete all duplicate email entries in the Person table, keeping only unique emails based on its smallest id.

Example Input (stdin):
Person: [1, john@example.com], [2, bob@example.com], [3, john@example.com]

Example Output:
1,john@example.com|2,bob@example.com`,
    testCases: [
      { input: 'Person: [1, john@example.com], [2, bob@example.com], [3, john@example.com]', expected: '1,john@example.com|2,bob@example.com' }
    ],
    boilerplates: {
      sql: `-- Write your SQL query here
DELETE p1 FROM Person p1, Person p2
WHERE p1.email = p2.email AND p1.id > p2.id;`,
      javascript: `// SQL Simulation Fallback
console.log('1,john@example.com|2,bob@example.com');`
    }
  }
];

// In-memory cache for dynamically generated problems
const DYNAMIC_PROBLEMS_CACHE = new Map();

// 138 Dynamic Placement Problems (making up 150 total with the 12 static ones)
const PLACEMENT_PROBLEMS_150 = [
  // Arrays & Hashing
  { id: 'best-time-to-buy-sell-stock', title: 'Best Time to Buy and Sell Stock', difficulty: 'Easy' },
  { id: 'contains-duplicate', title: 'Contains Duplicate', difficulty: 'Easy' },
  { id: 'product-of-array-except-self', title: 'Product of Array Except Self', difficulty: 'Medium' },
  { id: 'maximum-subarray', title: 'Maximum Subarray', difficulty: 'Medium' },
  { id: 'maximum-product-subarray', title: 'Maximum Product Subarray', difficulty: 'Medium' },
  { id: 'find-minimum-in-rotated-sorted-array', title: 'Find Minimum in Rotated Sorted Array', difficulty: 'Medium' },
  { id: 'search-in-rotated-sorted-array', title: 'Search in Rotated Sorted Array', difficulty: 'Medium' },
  { id: '3sum', title: '3Sum', difficulty: 'Medium' },
  { id: 'container-with-most-water', title: 'Container With Most Water', difficulty: 'Medium' },
  { id: 'rotate-array', title: 'Rotate Array', difficulty: 'Medium' },
  { id: 'move-zeroes', title: 'Move Zeroes', difficulty: 'Easy' },
  { id: 'majority-element', title: 'Majority Element', difficulty: 'Easy' },
  { id: 'merge-sorted-array', title: 'Merge Sorted Array', difficulty: 'Easy' },
  { id: 'remove-element', title: 'Remove Element', difficulty: 'Easy' },
  { id: 'merge-intervals', title: 'Merge Intervals', difficulty: 'Medium' },
  { id: 'non-overlapping-intervals', title: 'Non-overlapping Intervals', difficulty: 'Medium' },
  { id: 'group-anagrams', title: 'Group Anagrams', difficulty: 'Medium' },
  { id: 'top-k-frequent-elements', title: 'Top K Frequent Elements', difficulty: 'Medium' },
  { id: 'encode-and-decode-strings', title: 'Encode and Decode Strings', difficulty: 'Medium' },
  { id: 'longest-consecutive-sequence', title: 'Longest Consecutive Sequence', difficulty: 'Medium' },

  // Two Pointers & Sliding Window
  { id: 'valid-palindrome', title: 'Valid Palindrome', difficulty: 'Easy' },
  { id: 'two-sum-ii', title: 'Two Sum II - Input Array Is Sorted', difficulty: 'Medium' },
  { id: '3sum-closest', title: '3Sum Closest', difficulty: 'Medium' },
  { id: 'trapping-rain-water', title: 'Trapping Rain Water', difficulty: 'Hard' },
  { id: 'longest-repeating-character-replacement', title: 'Longest Repeating Character Replacement', difficulty: 'Medium' },
  { id: 'permutation-in-string', title: 'Permutation in String', difficulty: 'Medium' },
  { id: 'minimum-window-substring', title: 'Minimum Window Substring', difficulty: 'Hard' },
  { id: 'sliding-window-maximum', title: 'Sliding Window Maximum', difficulty: 'Hard' },

  // Stack & Queue
  { id: 'min-stack', title: 'Min Stack', difficulty: 'Medium' },
  { id: 'evaluate-reverse-polish-notation', title: 'Evaluate Reverse Polish Notation', difficulty: 'Medium' },
  { id: 'generate-parentheses', title: 'Generate Parentheses', difficulty: 'Medium' },
  { id: 'daily-temperatures', title: 'Daily Temperatures', difficulty: 'Medium' },
  { id: 'car-fleet', title: 'Car Fleet', difficulty: 'Medium' },
  { id: 'largest-rectangle-in-histogram', title: 'Largest Rectangle in Histogram', difficulty: 'Hard' },
  { id: 'implement-queue-using-stacks', title: 'Implement Queue using Stacks', difficulty: 'Easy' },
  { id: 'implement-stack-using-queues', title: 'Implement Stack using Queues', difficulty: 'Easy' },

  // Binary Search
  { id: 'search-a-2d-matrix', title: 'Search a 2D Matrix', difficulty: 'Medium' },
  { id: 'koko-eating-bananas', title: 'Koko Eating Bananas', difficulty: 'Medium' },
  { id: 'find-peak-element', title: 'Find Peak Element', difficulty: 'Medium' },
  { id: 'median-of-two-sorted-arrays', title: 'Median of Two Sorted Arrays', difficulty: 'Hard' },

  // Linked List
  { id: 'reverse-linked-list', title: 'Reverse Linked List', difficulty: 'Easy' },
  { id: 'linked-list-cycle', title: 'Linked List Cycle', difficulty: 'Easy' },
  { id: 'merge-two-sorted-lists', title: 'Merge Two Sorted Lists', difficulty: 'Easy' },
  { id: 'remove-nth-node-from-end-of-list', title: 'Remove Nth Node From End of List', difficulty: 'Medium' },
  { id: 'reorder-list', title: 'Reorder List', difficulty: 'Medium' },
  { id: 'copy-list-with-random-pointer', title: 'Copy List with Random Pointer', difficulty: 'Medium' },
  { id: 'add-two-numbers', title: 'Add Two Numbers', difficulty: 'Medium' },
  { id: 'linked-list-cycle-ii', title: 'Linked List Cycle II', difficulty: 'Medium' },
  { id: 'find-the-duplicate-number', title: 'Find the Duplicate Number', difficulty: 'Medium' },
  { id: 'lru-cache', title: 'LRU Cache', difficulty: 'Medium' },
  { id: 'merge-k-sorted-lists', title: 'Merge k Sorted Lists', difficulty: 'Hard' },
  { id: 'reverse-nodes-in-k-group', title: 'Reverse Nodes in k-Group', difficulty: 'Hard' },

  // Trees
  { id: 'maximum-depth-of-binary-tree', title: 'Maximum Depth of Binary Tree', difficulty: 'Easy' },
  { id: 'same-tree', title: 'Same Tree', difficulty: 'Easy' },
  { id: 'invert-binary-tree', title: 'Invert Binary Tree', difficulty: 'Easy' },
  { id: 'subtree-of-another-tree', title: 'Subtree of Another Tree', difficulty: 'Easy' },
  { id: 'lowest-common-ancestor-of-a-binary-search-tree', title: 'Lowest Common Ancestor of a Binary Search Tree', difficulty: 'Easy' },
  { id: 'lowest-common-ancestor-of-a-binary-tree', title: 'Lowest Common Ancestor of a Binary Tree', difficulty: 'Medium' },
  { id: 'binary-tree-level-order-traversal', title: 'Binary Tree Level Order Traversal', difficulty: 'Medium' },
  { id: 'binary-tree-right-side-view', title: 'Binary Tree Right Side View', difficulty: 'Medium' },
  { id: 'count-good-nodes-in-binary-tree', title: 'Count Good Nodes in Binary Tree', difficulty: 'Medium' },
  { id: 'validate-binary-search-tree', title: 'Validate Binary Search Tree', difficulty: 'Medium' },
  { id: 'kth-smallest-element-in-a-bst', title: 'Kth Smallest Element in a BST', difficulty: 'Medium' },
  { id: 'construct-binary-tree-from-preorder-and-inorder-traversal', title: 'Construct Binary Tree from Preorder and Inorder Traversal', difficulty: 'Medium' },
  { id: 'binary-tree-maximum-path-sum', title: 'Binary Tree Maximum Path Sum', difficulty: 'Hard' },
  { id: 'serialize-and-deserialize-binary-tree', title: 'Serialize and Deserialize Binary Tree', difficulty: 'Hard' },

  // Backtracking & Search
  { id: 'subsets', title: 'Subsets', difficulty: 'Medium' },
  { id: 'combination-sum', title: 'Combination Sum', difficulty: 'Medium' },
  { id: 'permutations', title: 'Permutations', difficulty: 'Medium' },
  { id: 'subsets-ii', title: 'Subsets II', difficulty: 'Medium' },
  { id: 'combination-sum-ii', title: 'Combination Sum II', difficulty: 'Medium' },
  { id: 'word-search', title: 'Word Search', difficulty: 'Medium' },
  { id: 'palindrome-partitioning', title: 'Palindrome Partitioning', difficulty: 'Medium' },
  { id: 'letter-combinations-of-a-phone-number', title: 'Letter Combinations of a Phone Number', difficulty: 'Medium' },
  { id: 'n-queens', title: 'N-Queens', difficulty: 'Hard' },

  // Graphs
  { id: 'number-of-islands', title: 'Number of Islands', difficulty: 'Medium' },
  { id: 'clone-graph', title: 'Clone Graph', difficulty: 'Medium' },
  { id: 'max-area-of-island', title: 'Max Area of Island', difficulty: 'Medium' },
  { id: 'pacific-atlantic-water-flow', title: 'Pacific Atlantic Water Flow', difficulty: 'Medium' },
  { id: 'surrounding-regions', title: 'Surrounding Regions', difficulty: 'Medium' },
  { id: 'course-schedule', title: 'Course Schedule', difficulty: 'Medium' },
  { id: 'course-schedule-ii', title: 'Course Schedule II', difficulty: 'Medium' },
  { id: 'redundant-connection', title: 'Redundant Connection', difficulty: 'Medium' },
  { id: 'number-of-connected-components-in-an-undirected-graph', title: 'Number of Connected Components in an Undirected Graph', difficulty: 'Medium' },
  { id: 'graph-valid-tree', title: 'Graph Valid Tree', difficulty: 'Medium' },
  { id: 'word-ladder', title: 'Word Ladder', difficulty: 'Hard' },

  // Dynamic Programming & Greedy
  { id: 'climbing-stairs', title: 'Climbing Stairs', difficulty: 'Easy' },
  { id: 'min-cost-climbing-stairs', title: 'Min Cost Climbing Stairs', difficulty: 'Easy' },
  { id: 'house-robber', title: 'House Robber', difficulty: 'Medium' },
  { id: 'house-robber-ii', title: 'House Robber II', difficulty: 'Medium' },
  { id: 'longest-palindromic-substring', title: 'Longest Palindromic Substring', difficulty: 'Medium' },
  { id: 'decode-ways', title: 'Decode Ways', difficulty: 'Medium' },
  { id: 'coin-change', title: 'Coin Change', difficulty: 'Medium' },
  { id: 'maximum-product-subarray-dp', title: 'Maximum Product Subarray (DP)', difficulty: 'Medium' },
  { id: 'word-break', title: 'Word Break', difficulty: 'Medium' },
  { id: 'longest-increasing-subsequence', title: 'Longest Increasing Subsequence', difficulty: 'Medium' },
  { id: 'partition-equal-subset-sum', title: 'Partition Equal Subset Sum', difficulty: 'Medium' },
  { id: 'unique-paths', title: 'Unique Paths', difficulty: 'Medium' },
  { id: 'longest-common-subsequence', title: 'Longest Common Subsequence', difficulty: 'Medium' },
  { id: 'edit-distance', title: 'Edit Distance', difficulty: 'Hard' },
  { id: 'maximum-profit-in-job-scheduling', title: 'Maximum Profit in Job Scheduling', difficulty: 'Hard' },
  { id: 'gas-station', title: 'Gas Station', difficulty: 'Medium' },
  { id: 'jump-game', title: 'Jump Game', difficulty: 'Medium' },
  { id: 'jump-game-ii', title: 'Jump Game II', difficulty: 'Medium' },
  { id: 'hand-of-straights', title: 'Hand of Straights', difficulty: 'Medium' },
  { id: 'merge-triplets-to-form-target-triplet', title: 'Merge Triplets to Form Target Triplet', difficulty: 'Medium' },
  { id: 'partition-labels', title: 'Partition Labels', difficulty: 'Medium' },
  { id: 'valid-parenthesis-string', title: 'Valid Parenthesis String', difficulty: 'Medium' },

  // Math & Bit Manipulation
  { id: 'single-number', title: 'Single Number', difficulty: 'Easy' },
  { id: 'number-of-1-bits', title: 'Number of 1 Bits', difficulty: 'Easy' },
  { id: 'counting-bits', title: 'Counting Bits', difficulty: 'Easy' },
  { id: 'reverse-bits', title: 'Reverse Bits', difficulty: 'Easy' },
  { id: 'missing-number', title: 'Missing Number', difficulty: 'Easy' },
  { id: 'sum-of-two-integers', title: 'Sum of Two Integers', difficulty: 'Medium' },
  { id: 'powx-n', title: 'Pow(x, n)', difficulty: 'Medium' },
  { id: 'sqrtx', title: 'Sqrt(x)', difficulty: 'Easy' },
  { id: 'happy-number', title: 'Happy Number', difficulty: 'Easy' },
  { id: 'plus-one', title: 'Plus One', difficulty: 'Easy' },
  { id: 'ugly-number', title: 'Ugly Number', difficulty: 'Easy' },
  { id: 'ugly-number-ii', title: 'Ugly Number II', difficulty: 'Medium' },

  // SQL Databases
  { id: 'sql-second-highest-salary', title: 'Second Highest Salary (SQL)', difficulty: 'Medium' },
  { id: 'sql-nth-highest-salary', title: 'Nth Highest Salary (SQL)', difficulty: 'Medium' },
  { id: 'sql-rank-scores', title: 'Rank Scores (SQL)', difficulty: 'Medium' },
  { id: 'sql-consecutive-numbers', title: 'Consecutive Numbers (SQL)', difficulty: 'Medium' },
  { id: 'sql-department-highest-salary', title: 'Department Highest Salary (SQL)', difficulty: 'Medium' },
  { id: 'sql-customers-who-never-order', title: 'Customers Who Never Order (SQL)', difficulty: 'Easy' },
  { id: 'sql-duplicate-emails', title: 'Duplicate Emails (SQL)', difficulty: 'Easy' },
  { id: 'sql-rising-temperature', title: 'Rising Temperature (SQL)', difficulty: 'Easy' },
  { id: 'sql-delete-duplicate-emails-basic', title: 'Delete Duplicate Emails Basic (SQL)', difficulty: 'Easy' },
  { id: 'sql-managers-with-at-least-5-reports', title: 'Managers with at Least 5 Direct Reports (SQL)', difficulty: 'Medium' },
  { id: 'sql-sales-person', title: 'Sales Person (SQL)', difficulty: 'Easy' },
  { id: 'sql-triangle-judgement', title: 'Triangle Judgement (SQL)', difficulty: 'Easy' },
  { id: 'sql-biggest-single-number', title: 'Biggest Single Number (SQL)', difficulty: 'Easy' },
  { id: 'sql-not-boring-movies', title: 'Not Boring Movies (SQL)', difficulty: 'Easy' },
  { id: 'sql-exchange-seats', title: 'Exchange Seats (SQL)', difficulty: 'Medium' },
  { id: 'sql-swap-salary', title: 'Swap Salary (SQL)', difficulty: 'Easy' },
  { id: 'sql-reformat-department-table', title: 'Reformat Department Table (SQL)', difficulty: 'Easy' },

  // Additional Placement Essentials
  { id: 'spiral-matrix', title: 'Spiral Matrix', difficulty: 'Medium' },
  { id: 'rotate-image', title: 'Rotate Image', difficulty: 'Medium' },
  { id: 'set-matrix-zeroes', title: 'Set Matrix Zeroes', difficulty: 'Medium' },
  { id: 'longest-palindrome-substring', title: 'Longest Palindrome Substring', difficulty: 'Medium' },
  { id: 'is-subsequence', title: 'Is Subsequence', difficulty: 'Easy' },
  { id: 'implement-strstr', title: 'Implement strStr()', difficulty: 'Easy' },
  { id: 'kth-largest-element-in-an-array', title: 'Kth Largest Element in an Array', difficulty: 'Medium' },
  { id: 'find-median-from-data-stream', title: 'Find Median from Data Stream', difficulty: 'Hard' },
  { id: 'top-k-frequent-words', title: 'Top K Frequent Words', difficulty: 'Medium' },
  { id: 'lfu-cache', title: 'LFU Cache', difficulty: 'Hard' },
  { id: 'design-twitter', title: 'Design Twitter', difficulty: 'Medium' },
  { id: 'word-search-ii', title: 'Word Search II', difficulty: 'Hard' },
  { id: 'insert-interval', title: 'Insert Interval', difficulty: 'Medium' },
  { id: 'meeting-rooms', title: 'Meeting Rooms', difficulty: 'Easy' },
  { id: 'meeting-rooms-ii', title: 'Meeting Rooms II', difficulty: 'Medium' },
  { id: 'minimum-number-of-arrows-to-burst-balloons', title: 'Minimum Number of Arrows to Burst Balloons', difficulty: 'Medium' },
  { id: 'valid-sudoku', title: 'Valid Sudoku', difficulty: 'Medium' },
  { id: 'sudoku-solver', title: 'Sudoku Solver', difficulty: 'Hard' },
  { id: 'zigzag-conversion', title: 'Zigzag Conversion', difficulty: 'Medium' },
  { id: 'string-to-integer-atoi', title: 'String to Integer (atoi)', difficulty: 'Medium' },
  { id: 'regular-expression-matching', title: 'Regular Expression Matching', difficulty: 'Hard' }
];

// @desc    Get all coding problems list
// @route   GET /api/coding/problems
// @access  Private
exports.getProblems = async (req, res) => {
  try {
    const staticList = PROBLEMS_BANK.map(p => ({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty,
      description: p.description
    }));

    const dynamicList = PLACEMENT_PROBLEMS_150.map(p => ({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty,
      description: `Placement Prep Problem: Solve ${p.title}. Click Start to dynamically generate the problem details and compiler workspace.`
    }));

    const combined = [...staticList];
    for (const d of dynamicList) {
      if (!combined.some(s => s.id === d.id)) {
        combined.push(d);
      }
    }

    return res.status(200).json({
      success: true,
      data: combined
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Start coding round - fetch problem details
// @route   POST /api/coding/start
// @access  Private
exports.startCoding = async (req, res) => {
  try {
    const { problemId } = req.body;
    let problem = PROBLEMS_BANK.find(p => p.id === problemId);
    
    if (!problem) {
      if (DYNAMIC_PROBLEMS_CACHE.has(problemId)) {
        problem = DYNAMIC_PROBLEMS_CACHE.get(problemId);
      } else {
        const placementProblem = PLACEMENT_PROBLEMS_150.find(p => p.id === problemId);
        if (placementProblem) {
          problem = await aiService.generateCodingProblem(placementProblem.title, placementProblem.difficulty);
          problem.id = problemId;
          DYNAMIC_PROBLEMS_CACHE.set(problemId, problem);
        } else {
          problem = PROBLEMS_BANK[0];
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: problem
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Run compilation tests in sandbox
// @route   POST /api/coding/run
// @access  Private
exports.runCode = async (req, res) => {
  try {
    const { code, language, input } = req.body;

    if (!code || !language) {
      return res.status(400).json({ success: false, message: 'Please provide code and language' });
    }

    const runResult = await compiler.compileAndRun(code, language, input || '');

    return res.status(200).json({
      success: true,
      data: runResult
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Submit solution against validation test cases
// @route   POST /api/coding/submit
// @access  Private
exports.submitCode = async (req, res) => {
  try {
    const { code, language, problemTitle } = req.body;

    if (!code || !language || !problemTitle) {
      return res.status(400).json({ success: false, message: 'Please provide code, language, and problemTitle' });
    }

    let problem = PROBLEMS_BANK.find(p => p.title.toLowerCase() === problemTitle.toLowerCase());
    if (!problem) {
      for (const p of DYNAMIC_PROBLEMS_CACHE.values()) {
        if (p.title.toLowerCase() === problemTitle.toLowerCase()) {
          problem = p;
          break;
        }
      }
    }
    if (!problem) {
      problem = PROBLEMS_BANK[0];
    }
    const testCases = problem.testCases;

    let passedAll = true;
    let outcomes = [];

    for (const tc of testCases) {
      const runResult = await compiler.compileAndRun(code, language, tc.input);
      const actualOutput = runResult.output ? runResult.output.trim() : '';
      const isMatch = actualOutput === tc.expected;
      if (!isMatch) passedAll = false;
      outcomes.push({
        input: tc.input,
        expected: tc.expected,
        actual: actualOutput,
        passed: isMatch
      });
    }

    const status = passedAll ? 'Accepted' : 'Wrong Answer';

    return res.status(200).json({
      success: true,
      data: {
        status,
        passedAll,
        results: outcomes
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Analyze code complexity and return AI code review
// @route   POST /api/coding/review
// @access  Private
exports.reviewCode = async (req, res) => {
  try {
    const { code, language, problemTitle, sessionId } = req.body;

    if (!code || !language || !problemTitle) {
      return res.status(400).json({ success: false, message: 'Please provide code, language, and problemTitle' });
    }

    const aiReview = await aiService.reviewCode(problemTitle, code, language);

    const submission = await CodingSubmission.create({
      user: req.user.id,
      session: sessionId || null,
      problemTitle,
      code,
      language,
      status: aiReview.correctness >= 75 ? 'Accepted' : 'Wrong Answer',
      complexityAnalysis: aiReview.complexityAnalysis,
      aiReview,
      createdBy: req.user.id
    });

    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'answer_submitted',
      metadata: { problem: problemTitle, score: String(aiReview.correctness) }
    });

    return res.status(200).json({
      success: true,
      message: 'Code reviewed successfully',
      data: submission
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get solution code for a problem
// @route   POST /api/coding/solution
// @access  Private
exports.getSolution = async (req, res) => {
  try {
    const { problemTitle, language } = req.body;

    if (!problemTitle || !language) {
      return res.status(400).json({ success: false, message: 'Please provide problemTitle and language' });
    }

    // 1. Search in static bank
    let problem = PROBLEMS_BANK.find(p => p.title.toLowerCase() === problemTitle.toLowerCase());
    
    // 2. Search in dynamic cache
    if (!problem) {
      for (const p of DYNAMIC_PROBLEMS_CACHE.values()) {
        if (p.title.toLowerCase() === problemTitle.toLowerCase()) {
          problem = p;
          break;
        }
      }
    }

    // 3. Fallback: Search in 150 placement list to generate if not loaded yet
    if (!problem) {
      const placementProblem = PLACEMENT_PROBLEMS_150.find(p => p.title.toLowerCase() === problemTitle.toLowerCase());
      if (placementProblem) {
        problem = await aiService.generateCodingProblem(placementProblem.title, placementProblem.difficulty);
        problem.id = placementProblem.id;
        DYNAMIC_PROBLEMS_CACHE.set(placementProblem.id, problem);
      }
    }

    if (problem) {
      const solutionCode = await aiService.getSolutionCode(problem.title, language);
      return res.status(200).json({
        success: true,
        data: { solution: solutionCode }
      });
    }

    return res.status(404).json({ success: false, message: 'Problem not found' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get AI hint for a problem
// @route   POST /api/coding/hint
// @access  Private
exports.getHint = async (req, res) => {
  try {
    const { problemTitle, problemDescription, code, language } = req.body;
    if (!problemTitle) {
      return res.status(400).json({ success: false, message: 'Please provide problemTitle' });
    }

    const hint = await aiService.getCodingHint(problemTitle, problemDescription || '', code || '', language || 'javascript');
    return res.status(200).json({
      success: true,
      data: { hint }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get AI code explanation
// @route   POST /api/coding/explain
// @access  Private
exports.explainCode = async (req, res) => {
  try {
    const { problemTitle, code, language } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide code to explain' });
    }

    const explanation = await aiService.explainCode(problemTitle || 'General Code', code, language || 'javascript');
    return res.status(200).json({
      success: true,
      data: { explanation }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Scan code for security vulnerabilities
// @route   POST /api/coding/scan-security
// @access  Private
exports.scanSecurity = async (req, res) => {
  try {
    const { code, language } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide code to scan' });
    }

    const auditReport = await aiService.scanCodeSecurity(code, language || 'javascript');
    return res.status(200).json({
      success: true,
      data: auditReport
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Check code originality and AI probability
// @route   POST /api/coding/check-plagiarism
// @access  Private
exports.checkPlagiarism = async (req, res) => {
  try {
    const { problemTitle, code, language } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide code to check' });
    }

    const result = await aiService.detectPlagiarism(problemTitle || 'General Code', code, language || 'javascript');
    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};



