import { TeamMatchMinLength } from '@modules/team/constants/team.constant';

/**
 * A team name reduced to what a person means by it: case, accents, punctuation and spacing do not count.
 * "  Équipe-Alpha! " and "equipe alpha" are the same name. Letters of every script (Arabic included) and digits stay.
 */
export function normalizeTeamName(name: string): string {
    return name
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}

/** Edit distance where swapping two neighbouring letters ("Alpah" for "Alpha") costs one edit. */
function editDistance(a: string, b: string): number {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const d: number[][] = Array.from({ length: rows }, () =>
        new Array<number>(cols).fill(0),
    );
    for (let i = 0; i < rows; i += 1) {
        d[i][0] = i;
    }
    for (let j = 0; j < cols; j += 1) {
        d[0][j] = j;
    }
    for (let i = 1; i < rows; i += 1) {
        for (let j = 1; j < cols; j += 1) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            d[i][j] = Math.min(
                d[i - 1][j] + 1,
                d[i][j - 1] + 1,
                d[i - 1][j - 1] + cost,
            );
            if (
                i > 1 &&
                j > 1 &&
                a[i - 1] === b[j - 2] &&
                a[i - 2] === b[j - 1]
            ) {
                d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
            }
        }
    }
    return d[a.length][b.length];
}

const digitsOf = (value: string): string =>
    (value.match(/\p{N}+/gu) ?? []).join(' ');

/**
 * Two names that differ only in one short word ("Team A" and "Team B", "Group X" and "Group Y") are two teams:
 * one letter is exactly what tells such teams apart.
 */
function differOnlyInShortWord(a: string, b: string): boolean {
    const wordsA = a.split(' ');
    const wordsB = b.split(' ');
    if (wordsA.length !== wordsB.length || wordsA.length < 2) {
        return false;
    }
    const differing = wordsA
        .map((word, index) => [word, wordsB[index]] as const)
        .filter(([x, y]) => x !== y);
    return (
        differing.length === 1 &&
        differing[0][0].length <= 2 &&
        differing[0][1].length <= 2
    );
}

/**
 * How alike two team names are, from 0 (nothing in common) to 1 (the same name).
 * It is the share of letters that are not edits, after normalising. Three traps score 0 on purpose:
 * names with different numbers ("Team1" and "Team2"), names that differ in one short word ("Team A" and "Team B"),
 * and names too short to compare by spelling.
 */
export function teamNameSimilarity(left: string, right: string): number {
    const a = normalizeTeamName(left);
    const b = normalizeTeamName(right);
    if (a === '' || b === '') {
        return 0;
    }
    if (a === b) {
        return 1;
    }
    if (digitsOf(a) !== digitsOf(b)) {
        return 0;
    }
    if (differOnlyInShortWord(a, b)) {
        return 0;
    }
    // Spacing is not spelling: "team alpha" and "teamalpha" compare as the same letters.
    const lettersA = a.replaceAll(' ', '');
    const lettersB = b.replaceAll(' ', '');
    if (lettersA === lettersB) {
        return 1;
    }
    if (Math.min(lettersA.length, lettersB.length) < TeamMatchMinLength) {
        return 0;
    }
    const longest = Math.max(lettersA.length, lettersB.length);
    return 1 - editDistance(lettersA, lettersB) / longest;
}

/**
 * The team whose name is the closest to `name`, when it is alike enough (`threshold`, 0 to 1). Ties go to the first
 * of the list, so callers pass the oldest team first.
 */
export function findSimilarTeam<T extends { name: string }>(
    name: string,
    teams: T[],
    threshold: number,
): T | undefined {
    let best: T | undefined;
    let bestScore = 0;
    for (const team of teams) {
        const score = teamNameSimilarity(name, team.name);
        // A tiny tolerance: 1 - 1/5 must count as 0.8 whatever the floating point says.
        if (score >= threshold - 1e-9 && score > bestScore) {
            best = team;
            bestScore = score;
        }
    }
    return best;
}
