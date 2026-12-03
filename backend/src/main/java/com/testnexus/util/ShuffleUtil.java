package com.testnexus.util;

import java.util.*;

/**
 * Deterministic shuffling for anti-cheat question/option randomization.
 *
 * Per-student, per-question shuffles are seeded from (studentId, questionId)
 * so the SAME permutation is reproducible on the server without persisting
 * anything: once when the exam is rendered to the student, and again when
 * grading that student's submission. Two different students get two
 * different (but individually stable) orders.
 */
public final class ShuffleUtil {
    private ShuffleUtil() {}

    /** displayedPosition -> originalIndex mapping for `size` options. */
    public static List<Integer> optionPermutation(long studentId, long questionId, int size) {
        List<Integer> idx = new ArrayList<>(size);
        for (int i = 0; i < size; i++) idx.add(i);
        Collections.shuffle(idx, new Random(seed(studentId, questionId)));
        return idx;
    }

    /** Maps a selected display-position index back to the option's original index. */
    public static int toOriginalIndex(long studentId, long questionId, int size, int displayedIndex) {
        if (size <= 0 || displayedIndex < 0 || displayedIndex >= size) return displayedIndex;
        return optionPermutation(studentId, questionId, size).get(displayedIndex);
    }

    public static int toDisplayIndex(long studentId, long questionId, int size, int originalIndex) {
        if (size <= 0 || originalIndex < 0 || originalIndex >= size) {
            return originalIndex;
        }
        List<Integer> permutation = optionPermutation(studentId, questionId, size);
        return permutation.indexOf(originalIndex);
    }

    /**
     * Resolves the actual subset of ids a given student was shown when a randomize-count cap
     * is configured (e.g. "10 of a 20-question MCQ pool"), using the same stable per-student
     * order as shuffledOrder(). count <= 0 or count >= ids.size() means "no cap — show all".
     */
    public static List<Long> resolveShownIds(long studentId, List<Long> ids, int count) {
        if (count > 0 && count < ids.size()) return shuffledOrder(studentId, ids).subList(0, count);
        return ids;
    }

    /** Stable per-student ordering of a list of question IDs (question-order randomization). */
    public static List<Long> shuffledOrder(long studentId, List<Long> ids) {
        List<Long> copy = new ArrayList<>(ids);
        Collections.shuffle(copy, new Random(studentId * 998_244_353L));
        return copy;
    }

    private static long seed(long studentId, long questionId) {
        return studentId * 1_000_003L + questionId;
    }
}
