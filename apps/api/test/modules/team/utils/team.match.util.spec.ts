import {
    findSimilarTeam,
    normalizeTeamName,
    teamNameSimilarity,
} from '@modules/team/utils/team.match.util';

describe('normalizeTeamName', () => {
    it('ignores case, accents, punctuation and spacing', () => {
        expect(normalizeTeamName('  Équipe-Alpha! ')).toBe('equipe alpha');
        expect(normalizeTeamName('TEAM   alpha')).toBe('team alpha');
        expect(normalizeTeamName('Team_Alpha.')).toBe('team alpha');
    });

    it('keeps digits and letters of every script', () => {
        expect(normalizeTeamName('Team 42')).toBe('team 42');
        expect(normalizeTeamName('فريق  النجوم')).toBe('فريق النجوم');
    });

    it('is empty for a name with no letter or digit', () => {
        expect(normalizeTeamName(' ?! ')).toBe('');
    });
});

describe('teamNameSimilarity', () => {
    it('is 1 for the same name written differently', () => {
        expect(teamNameSimilarity('Team Alpha', 'team  ALPHA')).toBe(1);
        expect(teamNameSimilarity('Équipe', 'equipe')).toBe(1);
        expect(teamNameSimilarity('Team Alpha', 'teamalpha')).toBe(1);
    });

    it('scores a forgotten, extra, wrong or swapped letter at 80% or more', () => {
        expect(teamNameSimilarity('Alpha', 'Alpa')).toBeGreaterThanOrEqual(0.8);
        expect(teamNameSimilarity('Alpha', 'Alphaa')).toBeGreaterThanOrEqual(
            0.8,
        );
        expect(teamNameSimilarity('Alpha', 'Alpho')).toBeGreaterThanOrEqual(
            0.8,
        );
        expect(teamNameSimilarity('Alpha', 'Alpah')).toBeGreaterThanOrEqual(
            0.8,
        );
        expect(
            teamNameSimilarity('Code Crushers', 'Code Crashers'),
        ).toBeGreaterThan(0.9);
    });

    it('scores different names low', () => {
        expect(teamNameSimilarity('Alpha', 'Alfa')).toBeLessThan(0.8);
        expect(teamNameSimilarity('Alpha Team', 'Beta Team')).toBeLessThan(0.8);
    });

    it('never matches names with different numbers', () => {
        expect(teamNameSimilarity('Team1', 'Team2')).toBe(0);
        expect(teamNameSimilarity('Team 10', 'Team 1')).toBe(0);
        expect(teamNameSimilarity('Team 2026', 'Team 2025')).toBe(0);
    });

    it('never matches names that differ in one short word', () => {
        expect(teamNameSimilarity('Team A', 'Team B')).toBe(0);
        expect(teamNameSimilarity('Group X', 'Group Y')).toBe(0);
    });

    it('still matches a typo next to a short word', () => {
        expect(
            teamNameSimilarity('Robo Warriors A', 'Robo Warriorz A'),
        ).toBeGreaterThanOrEqual(0.8);
    });

    it('only matches very short names when they are the same name', () => {
        expect(teamNameSimilarity('abc', 'abd')).toBe(0);
        expect(teamNameSimilarity('abc', 'ABC')).toBe(1);
    });

    it('is 0 when either name is empty', () => {
        expect(teamNameSimilarity('', 'Alpha')).toBe(0);
        expect(teamNameSimilarity('Alpha', '?!')).toBe(0);
    });

    it('is symmetrical', () => {
        expect(teamNameSimilarity('Alpha', 'Alpah')).toBe(
            teamNameSimilarity('Alpah', 'Alpha'),
        );
    });
});

describe('findSimilarTeam', () => {
    const alpha = { id: '1', name: 'Alpha' };
    const beta = { id: '2', name: 'Beta Squad' };
    const alphaTwo = { id: '3', name: 'Alpha 2' };

    it('finds the team a typo meant', () => {
        expect(findSimilarTeam('Alpah', [beta, alpha], 0.8)).toBe(alpha);
    });

    it('finds nothing below the threshold', () => {
        expect(
            findSimilarTeam('Gamma Ray', [alpha, beta], 0.8),
        ).toBeUndefined();
    });

    it('prefers the closest name', () => {
        const close = { id: '4', name: 'Alphas' };
        expect(findSimilarTeam('Alpha', [close, alpha], 0.8)).toBe(alpha);
    });

    it('keeps a numbered team apart from its sibling', () => {
        expect(findSimilarTeam('Alpha 3', [alphaTwo], 0.8)).toBeUndefined();
    });

    it('gives a tie to the first team', () => {
        const first = { id: 'a', name: 'Alphe' };
        const second = { id: 'b', name: 'Alphi' };
        expect(findSimilarTeam('Alpha', [first, second], 0.8)).toBe(first);
    });
});
