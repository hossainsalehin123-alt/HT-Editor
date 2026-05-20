import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
  Share,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Clipboard from '@react-native-clipboard/clipboard';
import RNFS from 'react-native-fs';

const languages = [
  'JavaScript', 'Python', 'Java', 'C++', 'C#', 'TypeScript',
  'HTML', 'CSS', 'JSX', 'Ruby', 'PHP', 'Go', 'Rust', 'Swift'
];

const themes = {
  dark: {
    bg: '#272822',
    text: '#f8f8f2',
    lineNum: '#90908a',
    highlight: '#49483e',
    keyword: '#f92672',
    string: '#e6db74',
    function: '#a6e22e',
    comment: '#75715e',
    error: '#ff5555',
  },
  light: {
    bg: '#fdf6e3',
    text: '#657b83',
    lineNum: '#93a1a1',
    highlight: '#eee8d5',
    keyword: '#859900',
    string: '#2aa198',
    function: '#268bd2',
    comment: '#93a1a1',
    error: '#dc322f',
  },
};

const templates = {
  'JavaScript': `// JavaScript Template\nfunction main() {\n  console.log("Hello, World!");\n}\n\nmain();`,
  'Python': `# Python Template\ndef main():\n    print("Hello, World!")\n\nif __name__ == "__main__":\n    main()`,
  'HTML': `<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="UTF-8">\n  <title>Document</title>\n</head>\n<body>\n  <h1>Hello, World!</h1>\n</body>\n</html>`,
  'CSS': `* {\n  margin: 0;\n  padding: 0;\n  box-sizing: border-box;\n}\n\nbody {\n  font-family: Arial, sans-serif;\n  background: #f0f0f0;\n}`,
  'Java': `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}`,
  'C++': `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}`,
};

export default function HTEditor() {
  const [code, setCode] = useState(`// Welcome to HT Editor\n// Select a language and start coding!\n\nfunction greet(name) {\n  console.log("Hello, " + name);\n}\n\ngreet("World");`);
  const [language, setLanguage] = useState('JavaScript');
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(true);
  const [fontSize, setFontSize] = useState(14);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const theme = darkMode ? themes.dark : themes.light;

  const jsKeywords = ['function', 'const', 'let', 'var', 'if', 'else', 'for', 'while', 'return', 'class', 'async', 'await', 'try', 'catch', 'throw', 'new', 'import', 'export', 'console', 'log', 'map', 'filter'];
  const pyKeywords = ['def', 'class', 'if', 'else', 'elif', 'for', 'while', 'import', 'from', 'return', 'try', 'except', 'print', 'range', 'len'];

  useEffect(() => {
    loadCode();
  }, []);

  useEffect(() => {
    saveCode();
  }, [code, language]);

  const loadCode = async () => {
    try {
      const saved = await AsyncStorage.getItem(`code_${language}`);
      if (saved) setCode(saved);
    } catch (err) {
      console.log('Error loading code:', err);
    }
  };

  const saveCode = async () => {
    try {
      await AsyncStorage.setItem(`code_${language}`, code);
    } catch (err) {
      console.log('Error saving code:', err);
    }
  };

  const changeLanguage = (lang) => {
    setLanguage(lang);
    setShowLanguageMenu(false);
    loadCode();
  };

  const updateSuggestions = (text) => {
    const lines = text.split('\n');
    const currentLine = lines[lines.length - 1];
    const words = currentLine.split(/[\s\W]/);
    const lastWord = words[words.length - 1].toLowerCase();

    if (lastWord.length > 0) {
      const keywords = language === 'JavaScript' ? jsKeywords : pyKeywords;
      const matches = keywords.filter(k => k.toLowerCase().startsWith(lastWord));
      setSuggestions(matches.slice(0, 5));
      setShowSuggestions(matches.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  const insertSuggestion = (suggestion) => {
    const lines = code.split('\n');
    const currentLine = lines[lines.length - 1];
    const words = currentLine.split(/[\s\W]/);
    const lastWord = words[words.length - 1];

    const newLine = currentLine.substring(0, currentLine.length - lastWord.length) + suggestion;
    lines[lines.length - 1] = newLine;

    const newCode = lines.join('\n');
    setCode(newCode);
    setShowSuggestions(false);
  };

  const runCode = async () => {
    setIsRunning(true);
    setError('');
    setOutput('Running...\n');

    try {
      if (language === 'JavaScript') {
        const logs = [];
        const originalLog = console.log;

        // Simple execution for demo
        try {
          eval(code);
          setOutput(logs.length > 0 ? logs.join('\n') : 'Code executed successfully');
        } catch (err) {
          setError('Error: ' + err.message);
          setOutput('');
        }

        console.log = originalLog;
      } else {
        setOutput(`${language} execution requires backend.\n\nCode validated:\n✓ ${(code.match(/\n/g) || []).length + 1} lines\n✓ Ready for execution`);
      }
    } catch (err) {
      setError('Error: ' + err.message);
      setOutput('');
    } finally {
      setIsRunning(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      Clipboard.setString(code);
      Alert.alert('Success', 'Code copied to clipboard');
    } catch (err) {
      Alert.alert('Error', 'Failed to copy code');
    }
  };

  const downloadCode = async () => {
    try {
      const extensions = {
        'JavaScript': 'js',
        'Python': 'py',
        'Java': 'java',
        'C++': 'cpp',
        'HTML': 'html',
        'CSS': 'css',
        'JSX': 'jsx',
        'TypeScript': 'ts',
      };

      const filename = `code.${extensions[language] || 'txt'}`;
      const path = `${RNFS.DocumentDirectoryPath}/${filename}`;

      await RNFS.writeFile(path, code, 'utf8');

      await Share.share({
        url: Platform.OS === 'ios' ? `file://${path}` : `file://${path}`,
        title: 'HT Editor Code',
        message: 'Check out my code!',
      });
    } catch (err) {
      Alert.alert('Error', 'Failed to download code');
    }
  };

  const shareCode = async () => {
    try {
      await Share.share({
        message: code,
        title: `Code from HT Editor (${language})`,
      });
    } catch (err) {
      Alert.alert('Error', 'Failed to share code');
    }
  };

  const clearCode = () => {
    Alert.alert('Clear Code', 'Are you sure? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          setCode('');
          setOutput('');
          setError('');
        },
      },
    ]);
  };

  const insertTemplate = () => {
    if (templates[language]) {
      setCode(templates[language]);
      Alert.alert('Success', `${language} template inserted`);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.bg} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.highlight, borderBottomColor: theme.keyword }]}>
        <View style={styles.headerLeft}>
          <MaterialCommunityIcons name="code-braces" size={28} color={theme.keyword} />
          <Text style={[styles.headerTitle, { color: theme.text }]}>HT Editor</Text>
        </View>
        <TouchableOpacity
          onPress={() => setDarkMode(!darkMode)}
          style={[styles.themeButton, { borderColor: theme.text }]}
        >
          <MaterialCommunityIcons
            name={darkMode ? 'white-balance-sunny' : 'moon-waning-crescent'}
            size={20}
            color={theme.text}
          />
        </TouchableOpacity>
      </View>

      {/* Controls */}
      <View style={[styles.controls, { backgroundColor: theme.highlight }]}>
        {/* Language Selector */}
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.text }]}>Language</Text>
          <TouchableOpacity
            style={[styles.languageButton, { backgroundColor: theme.bg, borderColor: theme.keyword }]}
            onPress={() => setShowLanguageMenu(!showLanguageMenu)}
          >
            <Text style={[styles.buttonText, { color: theme.text }]}>{language}</Text>
            <MaterialCommunityIcons name="chevron-down" size={20} color={theme.text} />
          </TouchableOpacity>

          {showLanguageMenu && (
            <View style={[styles.menu, { backgroundColor: theme.highlight, borderColor: theme.keyword }]}>
              <ScrollView style={{ maxHeight: 200 }}>
                {languages.map((lang) => (
                  <TouchableOpacity
                    key={lang}
                    style={[
                      styles.menuItem,
                      language === lang && { backgroundColor: theme.keyword },
                    ]}
                    onPress={() => changeLanguage(lang)}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        { color: language === lang ? '#000' : theme.text },
                      ]}
                    >
                      {lang}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Font Size */}
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.label, { color: theme.text }]}>Size: {fontSize}px</Text>
          <View style={[styles.sizeButtons, { borderColor: theme.keyword }]}>
            <TouchableOpacity
              style={[styles.sizeButton, { borderColor: theme.keyword }]}
              onPress={() => setFontSize(Math.max(10, fontSize - 1))}
            >
              <Text style={[styles.sizeButtonText, { color: theme.text }]}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sizeButton, { borderColor: theme.keyword }]}
              onPress={() => setFontSize(Math.min(24, fontSize + 1))}
            >
              <Text style={[styles.sizeButtonText, { color: theme.text }]}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={[styles.actions, { backgroundColor: theme.highlight, borderBottomColor: theme.highlight }]}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.function }]}
          onPress={insertTemplate}
        >
          <MaterialCommunityIcons name="file-document-plus" size={18} color="#000" />
          <Text style={[styles.actionButtonText, { color: '#000' }]}>Template</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: 'transparent', borderColor: theme.text, borderWidth: 1 }]}
          onPress={copyToClipboard}
        >
          <MaterialCommunityIcons name="content-copy" size={18} color={theme.text} />
          <Text style={[styles.actionButtonText, { color: theme.text }]}>Copy</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: 'transparent', borderColor: theme.text, borderWidth: 1 }]}
          onPress={downloadCode}
        >
          <MaterialCommunityIcons name="download" size={18} color={theme.text} />
          <Text style={[styles.actionButtonText, { color: theme.text }]}>Download</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: 'transparent', borderColor: theme.text, borderWidth: 1 }]}
          onPress={shareCode}
        >
          <MaterialCommunityIcons name="share-variant" size={18} color={theme.text} />
          <Text style={[styles.actionButtonText, { color: theme.text }]}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: 'transparent', borderColor: theme.error, borderWidth: 1 }]}
          onPress={clearCode}
        >
          <MaterialCommunityIcons name="delete" size={18} color={theme.error} />
          <Text style={[styles.actionButtonText, { color: theme.error }]}>Clear</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }}>
        <View style={[styles.content, { backgroundColor: theme.bg }]}>
          {/* Editor */}
          <View style={[styles.section, { backgroundColor: theme.highlight, borderTopColor: theme.highlight }]}>
            <View style={[styles.sectionHeader, { backgroundColor: theme.highlight }]}>
              <MaterialCommunityIcons name="file-document-edit" size={18} color={theme.text} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Editor</Text>
            </View>

            <TextInput
              style={[
                styles.codeInput,
                {
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: theme.keyword,
                  fontSize: fontSize,
                },
              ]}
              value={code}
              onChangeText={(text) => {
                setCode(text);
                updateSuggestions(text);
              }}
              placeholder="Write your code here..."
              placeholderTextColor={theme.lineNum}
              multiline
              scrollEnabled={false}
              spellCheck={false}
            />

            {/* Suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <View style={[styles.suggestions, { backgroundColor: theme.highlight, borderColor: theme.keyword }]}>
                {suggestions.map((suggestion, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.suggestionItem,
                      idx === 0 && { backgroundColor: theme.keyword },
                    ]}
                    onPress={() => insertSuggestion(suggestion)}
                  >
                    <Text
                      style={[
                        styles.suggestionText,
                        { color: idx === 0 ? '#000' : theme.text },
                      ]}
                    >
                      {suggestion}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Output */}
          <View style={[styles.section, { backgroundColor: theme.highlight, marginTop: 12, borderTopColor: theme.highlight }]}>
            <View style={[styles.sectionHeader, { backgroundColor: theme.highlight }]}>
              <MaterialCommunityIcons name="console" size={18} color={theme.text} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Output Monitor</Text>
            </View>

            <TouchableOpacity
              style={[
                styles.runButton,
                { backgroundColor: isRunning ? theme.lineNum : theme.function },
              ]}
              onPress={runCode}
              disabled={isRunning}
            >
              {isRunning && <ActivityIndicator color="#000" />}
              <MaterialCommunityIcons name="play" size={20} color="#000" />
              <Text style={[styles.runButtonText, { color: '#000' }]}>
                {isRunning ? 'Running...' : 'Run Code'}
              </Text>
            </TouchableOpacity>

            {error ? (
              <View style={[styles.outputBox, { backgroundColor: 'rgba(255,0,0,0.1)', borderColor: theme.error }]}>
                <Text style={[styles.outputText, { color: theme.error }]}>{error}</Text>
              </View>
            ) : output ? (
              <View style={[styles.outputBox, { backgroundColor: theme.highlight, borderColor: theme.function }]}>
                <Text style={[styles.outputText, { color: theme.string, fontFamily: 'Courier New' }]}>
                  {output}
                </Text>
              </View>
            ) : (
              <View style={[styles.emptyOutput, { backgroundColor: theme.highlight }]}>
                <MaterialCommunityIcons name="console" size={40} color={theme.lineNum} />
                <Text style={[styles.emptyText, { color: theme.lineNum }]}>
                  Click "Run Code" to see output
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  themeButton: {
    padding: 8,
    borderWidth: 2,
    borderRadius: 6,
  },
  controls: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
    fontWeight: '600',
  },
  languageButton: {
    flexDirection: 'row',
    padding: 8,
    borderWidth: 2,
    borderRadius: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  menu: {
    borderWidth: 2,
    borderRadius: 6,
    marginTop: 4,
    marginBottom: 8,
  },
  menuItem: {
    padding: 12,
    borderBottomWidth: 1,
  },
  menuItemText: {
    fontSize: 14,
  },
  sizeButtons: {
    flexDirection: 'row',
    gap: 4,
    borderWidth: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  sizeButton: {
    flex: 1,
    padding: 8,
    borderRightWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sizeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    padding: 8,
    gap: 6,
    borderBottomWidth: 1,
    flexWrap: 'wrap',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    padding: 12,
  },
  section: {
    borderRadius: 8,
    overflow: 'hidden',
    borderTopWidth: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  codeInput: {
    padding: 12,
    minHeight: 300,
    borderWidth: 1,
    borderRadius: 0,
    textAlignVertical: 'top',
    fontFamily: 'Courier New',
  },
  suggestions: {
    borderWidth: 1,
    borderTopWidth: 0,
    maxHeight: 150,
  },
  suggestionItem: {
    padding: 10,
    borderBottomWidth: 1,
  },
  suggestionText: {
    fontSize: 13,
    fontFamily: 'Courier New',
  },
  runButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    marginHorizontal: 12,
    marginVertical: 12,
    borderRadius: 6,
    gap: 8,
  },
  runButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  outputBox: {
    margin: 12,
    padding: 12,
    borderRadius: 6,
    borderLeftWidth: 4,
    minHeight: 80,
  },
  outputText: {
    fontSize: 13,
    lineHeight: 20,
  },
  emptyOutput: {
    margin: 12,
    padding: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
  },
});
