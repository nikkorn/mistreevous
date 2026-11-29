import { assert } from "chai";

import { NodeArgument, RootNodeDefinition } from "../../src/BehaviourTreeDefinition";
import { convertMDSLToJSON } from "../../src/mdsl/MDSLDefinitionParser";

/**
 * Creates the JSON definition expected for a tree where the child of the root node is a single action node.
 * @param call The name of the action function.
 * @param args The arguments of the action function.
 * @returns The expected JSON definition.
 */
const createActionDefinition = (call: string, args: NodeArgument[] = []): RootNodeDefinition[] => [
    { type: "root", child: { type: "action", call, args } }
];

describe("The MDSLDefinitionParser class has a convertMDSLToJSON function which takes a string MDSL definition and", () => {
    describe("errors when", () => {
        it("there is an invalid token count", () => {
            const mdslDefinition = "root {";

            assert.throws(() => convertMDSLToJSON(mdslDefinition), Error, "invalid token count");
        });

        it("there is a scope character mismatch", () => {
            const mdslDefinition = "root { flip { action [noop] }";

            assert.throws(() => convertMDSLToJSON(mdslDefinition), Error, "scope character mismatch");
        });

        it("a root node is not defined as the base of the definition", () => {
            const mdslDefinition = "flip { action [noop] }";

            assert.throws(() => convertMDSLToJSON(mdslDefinition), Error, "expected root node at base of definition");
        });

        it("a root node is the child of another node", () => {
            const mdslDefinition = "root { flip { root { action [noop] } } }";

            assert.throws(
                () => convertMDSLToJSON(mdslDefinition),
                Error,
                "a root node cannot be the child of another node"
            );
        });

        it("a decorator node has multiple child nodes", () => {
            const mdslDefinition = "root { flip { action [noop] action [noop] } }";

            assert.throws(
                () => convertMDSLToJSON(mdslDefinition),
                Error,
                "a decorator node must only have a single child node"
            );
        });

        it("a comment is not terminated", () => {
            const mdslDefinition = "root { action [Say] } /* this comment never ends";

            assert.throws(() => convertMDSLToJSON(mdslDefinition), Error, "unexpected token: /*");
        });

        describe("a string argument is not terminated", () => {
            it("and the definition has no comments", () => {
                const mdslDefinition = `root { action [Say, "hello] }`;

                assert.throws(() => convertMDSLToJSON(mdslDefinition), Error, "unterminated string literal");
            });

            it("and a later comment contains a double quote", () => {
                const mdslDefinition = `
                    root { action [Say, "hello] }
                    /* he said "hi" */
                `;

                assert.throws(() => convertMDSLToJSON(mdslDefinition), Error, "unterminated string literal");
            });
        });

        describe("an invalid node argument is defined for", () => {
            it("an action node", () => {
                const mdslDefinition = "root { action [noop, invalid-argument] }";

                assert.throws(
                    () => convertMDSLToJSON(mdslDefinition),
                    Error,
                    "invalid action node argument value 'invalid-argument', must be string, number, boolean, agent property reference or null"
                );
            });

            it("a condition node", () => {
                const mdslDefinition = "root { condition [noop, invalid-argument] }";

                assert.throws(
                    () => convertMDSLToJSON(mdslDefinition),
                    Error,
                    "invalid condition node argument value 'invalid-argument', must be string, number, boolean, agent property reference or null"
                );
            });
        });
    });

    it("returns the corresponding JSON definition", () => {
        const mdslDefinition = `
            root {
                selector while(IsHungry) {
                    sequence {
                        condition [HasDollars, 15]
                        action [OrderFood, "Pizza"] entry(PlayMusic, "pizza-song")
                    }
                    sequence {
                        condition [HasIngredient, "Steak"]
                        condition [HasIngredient, "Lobster"]
                        action [CookFood, "Surf 'n' Turf"]
                    }
                    sequence {
                        condition [HasIngredient, "Egg"]
                        branch [CookEggs]
                    }
                    sequence {
                        condition [HasIngredient, "Oats"]
                        action [CookFood, "Gruel"]
                    }
                    action [Starve] entry(OnStarveEntry) exit(OnStarveExit)
                }
            }

            root [CookEggs] {
                lotto [100, 100, 5] {
                    action [CookFood, "Omelette"]
                    action [CookFood, "Scrambled Eggs"]
                    action [CookFood, "Fried Egg Surprise!"]
                }
            }
        `;

        const expectedOutputDefinition: RootNodeDefinition[] = [
            {
                type: "root",
                child: {
                    type: "selector",
                    while: {
                        call: "IsHungry",
                        args: [],
                        succeedOnAbort: false
                    },
                    children: [
                        {
                            type: "sequence",
                            children: [
                                {
                                    type: "condition",
                                    call: "HasDollars",
                                    args: [15]
                                },
                                {
                                    type: "action",
                                    call: "OrderFood",
                                    args: ["Pizza"],
                                    entry: {
                                        call: "PlayMusic",
                                        args: ["pizza-song"]
                                    }
                                }
                            ]
                        },
                        {
                            type: "sequence",
                            children: [
                                {
                                    type: "condition",
                                    call: "HasIngredient",
                                    args: ["Steak"]
                                },
                                {
                                    type: "condition",
                                    call: "HasIngredient",
                                    args: ["Lobster"]
                                },
                                {
                                    type: "action",
                                    call: "CookFood",
                                    args: ["Surf 'n' Turf"]
                                }
                            ]
                        },
                        {
                            type: "sequence",
                            children: [
                                {
                                    type: "condition",
                                    call: "HasIngredient",
                                    args: ["Egg"]
                                },
                                {
                                    type: "branch",
                                    ref: "CookEggs"
                                }
                            ]
                        },
                        {
                            type: "sequence",
                            children: [
                                {
                                    type: "condition",
                                    call: "HasIngredient",
                                    args: ["Oats"]
                                },
                                {
                                    type: "action",
                                    call: "CookFood",
                                    args: ["Gruel"]
                                }
                            ]
                        },
                        {
                            type: "action",
                            call: "Starve",
                            args: [],
                            entry: {
                                call: "OnStarveEntry",
                                args: []
                            },
                            exit: {
                                call: "OnStarveExit",
                                args: []
                            }
                        }
                    ]
                }
            },
            {
                type: "root",
                id: "CookEggs",
                child: {
                    type: "lotto",
                    weights: [100, 100, 5],
                    children: [
                        {
                            type: "action",
                            call: "CookFood",
                            args: ["Omelette"]
                        },
                        {
                            type: "action",
                            call: "CookFood",
                            args: ["Scrambled Eggs"]
                        },
                        {
                            type: "action",
                            call: "CookFood",
                            args: ["Fried Egg Surprise!"]
                        }
                    ]
                }
            }
        ];

        assert.deepEqual(convertMDSLToJSON(mdslDefinition), expectedOutputDefinition);
    });

    describe("handles comments", () => {
        it("that are single or multi line", () => {
            const mdslDefinition = `
            /* This is the root */
            root {
                /* Run this selector while we are hungry */
                selector while(IsHungry) {
                    /* Order pizza if we can afford it */
                    sequence {
                        /* $15 sounds reasonable for a pizza */
                        condition [HasDollars, 15]
                        action [OrderFood, "Pizza"] entry(PlayMusic, "pizza-song")
                    }
                    /* We can't afford pizza, but can we make "Surf 'n' Turf"? */
                    sequence {
                        condition [HasIngredient, "Steak"]
                        condition [HasIngredient, "Lobster"]
                        action [CookFood, "Surf 'n' Turf" /* I'm pretty sure this is how it is spelled */]
                    }
                    /* We couldn't make "Surf 'n' Turf" :( Can we make some eggs? */
                    sequence {
                        condition [HasIngredient, "Egg"]
                        branch [CookEggs]
                    }
                    /* 
                        We are running out of options. 
                        We would settle for some gruel at this point! 
                    */
                    sequence {
                        condition [HasIngredient, "Oats"]
                        action [CookFood, "Gruel"]
                    }
                    /*Oh no we starved!*/
                    action [Starve] entry(OnStarveEntry) /* Do a thing before we start starving */ exit(OnStarveExit) /* Do a thing after we finish starving */
                }
            }
        `;

            const expectedOutputDefinition: RootNodeDefinition[] = [
                {
                    type: "root",
                    child: {
                        type: "selector",
                        while: {
                            call: "IsHungry",
                            args: [],
                            succeedOnAbort: false
                        },
                        children: [
                            {
                                type: "sequence",
                                children: [
                                    {
                                        type: "condition",
                                        call: "HasDollars",
                                        args: [15]
                                    },
                                    {
                                        type: "action",
                                        call: "OrderFood",
                                        args: ["Pizza"],
                                        entry: {
                                            call: "PlayMusic",
                                            args: ["pizza-song"]
                                        }
                                    }
                                ]
                            },
                            {
                                type: "sequence",
                                children: [
                                    {
                                        type: "condition",
                                        call: "HasIngredient",
                                        args: ["Steak"]
                                    },
                                    {
                                        type: "condition",
                                        call: "HasIngredient",
                                        args: ["Lobster"]
                                    },
                                    {
                                        type: "action",
                                        call: "CookFood",
                                        args: ["Surf 'n' Turf"]
                                    }
                                ]
                            },
                            {
                                type: "sequence",
                                children: [
                                    {
                                        type: "condition",
                                        call: "HasIngredient",
                                        args: ["Egg"]
                                    },
                                    {
                                        type: "branch",
                                        ref: "CookEggs"
                                    }
                                ]
                            },
                            {
                                type: "sequence",
                                children: [
                                    {
                                        type: "condition",
                                        call: "HasIngredient",
                                        args: ["Oats"]
                                    },
                                    {
                                        type: "action",
                                        call: "CookFood",
                                        args: ["Gruel"]
                                    }
                                ]
                            },
                            {
                                type: "action",
                                call: "Starve",
                                args: [],
                                entry: {
                                    call: "OnStarveEntry",
                                    args: []
                                },
                                exit: {
                                    call: "OnStarveExit",
                                    args: []
                                }
                            }
                        ]
                    }
                }
            ];

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), expectedOutputDefinition);
        });

        it("in definitions with Windows line endings", () => {
            const mdslDefinition = [
                "/*",
                "    This comment spans",
                "    multiple lines",
                "*/",
                "root {",
                '    action [Say, "hello"]',
                "}"
            ].join("\r\n");

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say", ["hello"]));
        });

        it("that are empty", () => {
            const mdslDefinition = "root { /**/ action [Say] }";

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say"));
        });

        it("that contain asterisks and forward slashes", () => {
            const mdslDefinition = "root { /* a * b / c ** d // e */ action [Say] }";

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say"));
        });

        it("that start and end with multiple asterisks", () => {
            const mdslDefinition = `
                /*** header ***/
                root {
                    /** doc **/
                    action [Say]
                }
            `;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say"));
        });

        it("that contain a comment opener by ending at the first terminator", () => {
            const mdslDefinition = "root { /* outer /* inner */ action [Say] }";

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say"));
        });

        it("that contain unbalanced brackets, braces and parentheses", () => {
            const mdslDefinition = "root { /* { [ ( */ action [Say] /* ) ] } */ }";

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say"));
        });

        it("that contain unmatched double quotes", () => {
            const mdslDefinition = `
                /* This comment has an unmatched " quote */
                root {
                    action [Say, "hello"] /* So does " this one */
                }
            `;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say", ["hello"]));
        });

        it("that contain string literals", () => {
            const mdslDefinition = `/* "first" "second" */ root { action [Say, "third"] }`;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say", ["third"]));
        });

        it("that contain escaped double quotes", () => {
            const mdslDefinition = `/* she said \\"hi\\" and \\" */ root { action [Say] }`;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say"));
        });

        it("that contain MDSL", () => {
            const mdslDefinition = `
                root {
                    sequence {
                        /* action [Hidden, "x"] } */
                        action [Say, "y"]
                    }
                }
            `;

            const expectedOutputDefinition: RootNodeDefinition[] = [
                {
                    type: "root",
                    child: {
                        type: "sequence",
                        children: [
                            {
                                type: "action",
                                call: "Say",
                                args: ["y"]
                            }
                        ]
                    }
                }
            ];

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), expectedOutputDefinition);
        });

        it("that look like string literal placeholders", () => {
            const mdslDefinition = `/* @@0@@ */ root { action [Say, "real"] }`;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say", ["real"]));
        });

        it("that directly follow each other", () => {
            const mdslDefinition = "root { /*a*//*b*//*c*/ action [Say] }";

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say"));
        });

        it("that are placed between tokens without whitespace", () => {
            const mdslDefinition = `root{/*a*/action/*b*/[Say,/*c*/"hello"/*d*/]/*e*/}`;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say", ["hello"]));
        });

        it("that are placed inside argument lists and between attributes", () => {
            const mdslDefinition = `
                root {
                    action [Say, /* greeting */ "hello"] entry(OnEntry) /* between */ exit(OnExit)
                }
            `;

            const expectedOutputDefinition: RootNodeDefinition[] = [
                {
                    type: "root",
                    child: {
                        type: "action",
                        call: "Say",
                        args: ["hello"],
                        entry: {
                            call: "OnEntry",
                            args: []
                        },
                        exit: {
                            call: "OnExit",
                            args: []
                        }
                    }
                }
            ];

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), expectedOutputDefinition);
        });

        it("that are inside string arguments by treating them as part of the string", () => {
            const mdslDefinition = `
                root {
                    sequence {
                        action [Say, "see /* this */ here"]
                        action [Say, "http://x/*y*/z"]
                        action [Say, "a", "b /* c", "d */ e"]
                    }
                }
            `;

            const expectedOutputDefinition: RootNodeDefinition[] = [
                {
                    type: "root",
                    child: {
                        type: "sequence",
                        children: [
                            {
                                type: "action",
                                call: "Say",
                                args: ["see /* this */ here"]
                            },
                            {
                                type: "action",
                                call: "Say",
                                args: ["http://x/*y*/z"]
                            },
                            {
                                type: "action",
                                call: "Say",
                                args: ["a", "b /* c", "d */ e"]
                            }
                        ]
                    }
                }
            ];

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), expectedOutputDefinition);
        });
    });

    describe("handles escaped double quotes in string arguments", () => {
        it("with a single escaped double quote", () => {
            const mdslDefinition = `root { action [Say, "he said \\"hi\\""] }`;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say", ['he said "hi"']));
        });

        it("with multiple escaped double quotes", () => {
            const mdslDefinition = `root { action [Say, "a \\"b\\" c \\"d\\""] }`;

            assert.deepEqual(convertMDSLToJSON(mdslDefinition), createActionDefinition("Say", ['a "b" c "d"']));
        });
    });
});
