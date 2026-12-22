package com.krikbuzz.util;

public final class InputSanitizer {

    private InputSanitizer() {}

    public static String cleanText(String input, int maxLen) {
        if (input == null) return "";
        String cleaned = input
                .replaceAll("[\\p{Cntrl}&&[^\n\t]]", "")
                .trim();
        if (cleaned.length() > maxLen) {
            cleaned = cleaned.substring(0, maxLen);
        }
        return cleaned;
    }

    public static String neutralizePromptInjection(String input) {
        return cleanText(input, 500)
                .replace("<", "&lt;")
                .replace(">", "&gt;");
    }
}
