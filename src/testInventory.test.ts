// T34
test("inventory: automated tests cover steering and scoring, lives and respawning, Game Over and Restart, and local saving with its failure path", async () => {
    const fs = await import(/* @vite-ignore */ ['node', 'fs'].join(':')) as { readFileSync(p: string, e: 'utf8'): string };
    const areas: [string, string][][] = [
    [
        [
            "src/game/steering.test.ts",
            "steering: holding Up moves the head toward the top every step"
        ],
        [
            "src/game/world.test.ts",
            "world: eating a pellet adds 10 points, 3 points of length, and keeps 20 pellets"
        ],
        [
            "src/app/session.test.ts",
            "session: food raises score by 10 and best follows live"
        ],
        [
            "src/ui/App.test.tsx",
            "App: mouse then keyboard steering curve the snake smoothly"
        ]
    ],
    [
        [
            "src/game/world.test.ts",
            "world: hitting an opponent costs exactly one life and keeps the score"
        ],
        [
            "src/game/world.test.ts",
            "world: respawn is short, protected, clear and keeps the score"
        ],
        [
            "src/game/rules.test.ts",
            "rules: milestones are not re-awarded after a respawn"
        ],
        [
            "src/app/session.test.ts",
            "session: milestone life, collision cost and respawn reach the snapshot"
        ]
    ],
    [
        [
            "src/game/world.test.ts",
            "world: the last life ends the game once and freezes it"
        ],
        [
            "src/game/rules.test.ts",
            "rules: restart resets the game and carries the rng forward"
        ],
        [
            "src/app/session.test.ts",
            "session: the last life gives gameOver, and restart keeps the page best"
        ],
        [
            "src/ui/App.test.tsx",
            "App: journey 1 without persistence — food, extra life, crash, shield, Game Over, Restart"
        ]
    ],
    [
        [
            "src/storage/store.test.ts",
            "store: save writes the versioned key and round-trips through jsdom localStorage"
        ],
        [
            "src/storage/store.test.ts",
            "store: a later write that throws demotes to failed for the rest of the page"
        ],
        [
            "src/app/session.storage.test.ts",
            "session+store: a new best is saved before the tick returns and survives a new session"
        ],
        [
            "src/app/session.storage.test.ts",
            "session+store: unavailable storage keeps Game Over, Restart, best and preferences for the page"
        ],
        [
            "src/ui/App.storage.test.tsx",
            "App+storage: a new best is saved and shown after reopening"
        ],
        [
            "src/ui/App.storage.test.tsx",
            "App+storage: unavailable storage shows the notice and play, Game Over and Restart keep page values"
        ]
    ]
];
    expect(areas).toHaveLength(4);
    for (const area of areas) {
        expect(area.length).toBeGreaterThan(0);
        for (const [path, name] of area) {
            const source = fs.readFileSync(path, 'utf8');
            const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            expect(source).toMatch(new RegExp("\\b(?:test|it)\\(\\s*(['\"])" + escaped + "\\1"));
            expect(source).not.toMatch(/\.(?:skip|only|todo)\s*\(/);
        }
    }
});
