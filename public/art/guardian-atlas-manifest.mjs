// Generated from original painted guardian art by scripts/generate_guardian_atlases.py.
export const guardianAtlas=Object.freeze({
  "thorn": {
    "url": "./art/guardian-atlases/thorn.webp",
    "width": 1024,
    "height": 315,
    "sha256": "3a4f54bc092eb7dbf6326f10bbfea16cf6ca72fc778853e2da1aae928e6bb5a1",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          218,
          194
        ],
        "x": 0,
        "y": 0,
        "px": 113,
        "py": 57,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.012
          ]
        ]
      },
      {
        "id": "neck",
        "parent": "body",
        "rect": [
          230,
          4,
          106,
          88
        ],
        "x": 0,
        "y": -23,
        "px": 51,
        "py": 53,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "head",
            0.25
          ]
        ]
      },
      {
        "id": "head",
        "parent": "neck",
        "rect": [
          344,
          4,
          296,
          202
        ],
        "x": 0,
        "y": -2,
        "px": 139,
        "py": 163,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.3
          ]
        ]
      },
      {
        "id": "left-thigh",
        "parent": "body",
        "rect": [
          648,
          4,
          76,
          97
        ],
        "x": -23,
        "y": 46,
        "px": 46,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.018
          ],
          [
            "strike",
            -0.05
          ]
        ]
      },
      {
        "id": "left-foot",
        "parent": "left-thigh",
        "rect": [
          732,
          4,
          86,
          91
        ],
        "x": -6,
        "y": 26,
        "px": 55,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            -0.07
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          826,
          4,
          106,
          100
        ],
        "x": -38,
        "y": -9,
        "px": 85,
        "py": 25,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          940,
          4,
          76,
          88
        ],
        "x": -29,
        "y": 23,
        "px": 54,
        "py": 19,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          4,
          214,
          62,
          53
        ],
        "x": -15,
        "y": 22,
        "px": 32,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "right-thigh",
        "parent": "body",
        "rect": [
          74,
          214,
          74,
          97
        ],
        "x": 23,
        "y": 46,
        "px": 30,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.018
          ],
          [
            "strike",
            0.05
          ]
        ]
      },
      {
        "id": "right-foot",
        "parent": "right-thigh",
        "rect": [
          156,
          214,
          86,
          91
        ],
        "x": 6,
        "y": 26,
        "px": 35,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.07
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          250,
          214,
          109,
          97
        ],
        "x": 38,
        "y": -9,
        "px": 22,
        "py": 23,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          367,
          214,
          77,
          85
        ],
        "x": 29,
        "y": 23,
        "px": 22,
        "py": 17,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          452,
          214,
          62,
          53
        ],
        "x": 15,
        "y": 22,
        "px": 32,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            0.13
          ]
        ]
      },
      {
        "id": "tail-base",
        "parent": "body",
        "rect": [
          522,
          214,
          128,
          72
        ],
        "x": 0,
        "y": 46,
        "px": 19,
        "py": 13,
        "z": -6,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.65
          ]
        ]
      },
      {
        "id": "tail-tip",
        "parent": "tail-base",
        "rect": [
          658,
          214,
          118,
          55
        ],
        "x": 42,
        "y": 19,
        "px": 14,
        "py": 40,
        "z": -5,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.55
          ]
        ]
      }
    ]
  },
  "slime": {
    "url": "./art/guardian-atlases/slime.webp",
    "width": 1024,
    "height": 517,
    "sha256": "72d69e2b5def32b97bdfcc2cec5025be9ed84382047381ea5e5c59519c95a8e6",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          302,
          260
        ],
        "x": 0,
        "y": 0,
        "px": 151,
        "py": 101,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.022
          ]
        ]
      },
      {
        "id": "crown",
        "parent": "body",
        "rect": [
          314,
          4,
          170,
          104
        ],
        "x": 0,
        "y": -39,
        "px": 93,
        "py": 93,
        "z": 7,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.4
          ],
          [
            "breath",
            0.05
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          492,
          4,
          87,
          87
        ],
        "x": -58,
        "y": 19,
        "px": 64,
        "py": 28,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          587,
          4,
          73,
          66
        ],
        "x": -18,
        "y": 14,
        "px": 54,
        "py": 36,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          668,
          4,
          74,
          66
        ],
        "x": -15,
        "y": -4,
        "px": 37,
        "py": 35,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.12
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          750,
          4,
          92,
          85
        ],
        "x": 58,
        "y": 19,
        "px": 25,
        "py": 26,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          850,
          4,
          68,
          65
        ],
        "x": 18,
        "y": 14,
        "px": 15,
        "py": 36,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          926,
          4,
          74,
          66
        ],
        "x": 15,
        "y": -4,
        "px": 37,
        "py": 35,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.12
          ]
        ]
      },
      {
        "id": "staff",
        "parent": "right-hand",
        "rect": [
          4,
          272,
          29,
          241
        ],
        "x": -3,
        "y": -1,
        "px": 10,
        "py": 189,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.45
          ]
        ]
      },
      {
        "id": "staff-orb",
        "parent": "staff",
        "rect": [
          41,
          272,
          90,
          93
        ],
        "x": 5,
        "y": -89,
        "px": 51,
        "py": 89,
        "z": 7,
        "scale": 0.5,
        "motion": [
          [
            "head",
            0.8
          ]
        ]
      }
    ]
  },
  "snow": {
    "url": "./art/guardian-atlases/snow.webp",
    "width": 1024,
    "height": 333,
    "sha256": "91af0f062da9193bc6d282ccffa8c7442b9e14363ea7e6a7802e6a0da62d02d0",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          227,
          190
        ],
        "x": 0,
        "y": 0,
        "px": 117,
        "py": 63,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.012
          ]
        ]
      },
      {
        "id": "neck",
        "parent": "body",
        "rect": [
          239,
          4,
          119,
          87
        ],
        "x": 0,
        "y": -25,
        "px": 60,
        "py": 45,
        "z": 2,
        "scale": 0.5,
        "motion": [
          [
            "head",
            0.22
          ]
        ]
      },
      {
        "id": "head",
        "parent": "neck",
        "rect": [
          366,
          4,
          184,
          162
        ],
        "x": 0,
        "y": 1,
        "px": 89,
        "py": 141,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.3
          ]
        ]
      },
      {
        "id": "left-thigh",
        "parent": "body",
        "rect": [
          558,
          4,
          82,
          95
        ],
        "x": -23,
        "y": 43,
        "px": 49,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.018
          ],
          [
            "strike",
            -0.05
          ]
        ]
      },
      {
        "id": "left-foot",
        "parent": "left-thigh",
        "rect": [
          648,
          4,
          94,
          95
        ],
        "x": -6,
        "y": 25,
        "px": 65,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            -0.07
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          750,
          4,
          112,
          131
        ],
        "x": -43,
        "y": -13,
        "px": 79,
        "py": 26,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          870,
          4,
          92,
          115
        ],
        "x": -22,
        "y": 35,
        "px": 59,
        "py": 23,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          4,
          202,
          82,
          53
        ],
        "x": -13,
        "y": 30,
        "px": 43,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "right-thigh",
        "parent": "body",
        "rect": [
          94,
          202,
          80,
          95
        ],
        "x": 23,
        "y": 43,
        "px": 33,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.018
          ],
          [
            "strike",
            0.05
          ]
        ]
      },
      {
        "id": "right-foot",
        "parent": "right-thigh",
        "rect": [
          182,
          202,
          94,
          95
        ],
        "x": 6,
        "y": 25,
        "px": 33,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.07
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          284,
          202,
          113,
          127
        ],
        "x": 43,
        "y": -13,
        "px": 32,
        "py": 23,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          405,
          202,
          92,
          109
        ],
        "x": 22,
        "y": 35,
        "px": 32,
        "py": 19,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          505,
          202,
          82,
          53
        ],
        "x": 13,
        "y": 30,
        "px": 43,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            0.13
          ]
        ]
      }
    ]
  },
  "dragon": {
    "url": "./art/guardian-atlases/dragon.webp",
    "width": 1024,
    "height": 361,
    "sha256": "f7e0c8fa766333716c854798a92a3f029634fc0909c83ac8e134bf5332434746",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          196,
          185
        ],
        "x": 0,
        "y": 0,
        "px": 97,
        "py": 48,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.016
          ]
        ]
      },
      {
        "id": "head",
        "parent": "body",
        "rect": [
          208,
          4,
          264,
          176
        ],
        "x": 0,
        "y": -23,
        "px": 135,
        "py": 143,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.2
          ]
        ]
      },
      {
        "id": "left-wing",
        "parent": "body",
        "rect": [
          480,
          4,
          151,
          160
        ],
        "x": -27,
        "y": -9,
        "px": 137,
        "py": 114,
        "z": -7,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.7
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-wingtip",
        "parent": "left-wing",
        "rect": [
          639,
          4,
          92,
          129
        ],
        "x": -41.58,
        "y": -21.6,
        "px": 65,
        "py": 61,
        "z": -8,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.4
          ],
          [
            "breath",
            -0.025
          ]
        ]
      },
      {
        "id": "left-thigh",
        "parent": "body",
        "rect": [
          739,
          4,
          69,
          87
        ],
        "x": -20,
        "y": 43,
        "px": 42,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.018
          ],
          [
            "strike",
            -0.05
          ]
        ]
      },
      {
        "id": "left-foot",
        "parent": "left-thigh",
        "rect": [
          816,
          4,
          81,
          95
        ],
        "x": -6,
        "y": 21,
        "px": 58,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            -0.07
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          905,
          4,
          74,
          77
        ],
        "x": -28,
        "y": 2,
        "px": 58,
        "py": 17,
        "z": 2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          4,
          197,
          53,
          70
        ],
        "x": -19,
        "y": 19,
        "px": 34,
        "py": 14,
        "z": 3,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          65,
          197,
          45,
          53
        ],
        "x": -8,
        "y": 19,
        "px": 23,
        "py": 18,
        "z": 4,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "right-wing",
        "parent": "body",
        "rect": [
          118,
          197,
          151,
          160
        ],
        "x": 27,
        "y": -9,
        "px": 13,
        "py": 114,
        "z": -7,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.7
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-wingtip",
        "parent": "right-wing",
        "rect": [
          277,
          197,
          92,
          129
        ],
        "x": 41.58,
        "y": -21.6,
        "px": 26,
        "py": 61,
        "z": -8,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.4
          ],
          [
            "breath",
            0.025
          ]
        ]
      },
      {
        "id": "right-thigh",
        "parent": "body",
        "rect": [
          377,
          197,
          67,
          87
        ],
        "x": 20,
        "y": 43,
        "px": 27,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.018
          ],
          [
            "strike",
            0.05
          ]
        ]
      },
      {
        "id": "right-foot",
        "parent": "right-thigh",
        "rect": [
          452,
          197,
          76,
          95
        ],
        "x": 6,
        "y": 21,
        "px": 22,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.07
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          536,
          197,
          77,
          74
        ],
        "x": 28,
        "y": 2,
        "px": 17,
        "py": 15,
        "z": 2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          621,
          197,
          53,
          67
        ],
        "x": 19,
        "y": 19,
        "px": 18,
        "py": 12,
        "z": 3,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          682,
          197,
          45,
          53
        ],
        "x": 8,
        "y": 19,
        "px": 23,
        "py": 18,
        "z": 4,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            0.13
          ]
        ]
      },
      {
        "id": "tail-base",
        "parent": "body",
        "rect": [
          735,
          197,
          131,
          83
        ],
        "x": 15,
        "y": 42,
        "px": 21,
        "py": 13,
        "z": -6,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.65
          ]
        ]
      },
      {
        "id": "tail-tip",
        "parent": "tail-base",
        "rect": [
          874,
          197,
          115,
          63
        ],
        "x": 42,
        "y": 24,
        "px": 16,
        "py": 59,
        "z": -5,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.55
          ]
        ]
      }
    ]
  },
  "forge": {
    "url": "./art/guardian-atlases/forge.webp",
    "width": 1024,
    "height": 373,
    "sha256": "762f6e4f512e7e428754ce06c81a05cfbe717e40bb76a42697427af80964e0ae",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          218,
          184
        ],
        "x": 0,
        "y": 0,
        "px": 101,
        "py": 57,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.012
          ]
        ]
      },
      {
        "id": "neck",
        "parent": "body",
        "rect": [
          230,
          4,
          127,
          81
        ],
        "x": 0,
        "y": -26,
        "px": 63,
        "py": 37,
        "z": 2,
        "scale": 0.5,
        "motion": [
          [
            "head",
            0.2
          ]
        ]
      },
      {
        "id": "head",
        "parent": "neck",
        "rect": [
          365,
          4,
          244,
          200
        ],
        "x": 0,
        "y": -1,
        "px": 127,
        "py": 159,
        "z": 7,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.2
          ]
        ]
      },
      {
        "id": "left-thigh",
        "parent": "body",
        "rect": [
          617,
          4,
          90,
          97
        ],
        "x": -25,
        "y": 44,
        "px": 53,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.018
          ],
          [
            "strike",
            -0.05
          ]
        ]
      },
      {
        "id": "left-foot",
        "parent": "left-thigh",
        "rect": [
          715,
          4,
          103,
          89
        ],
        "x": -6,
        "y": 26,
        "px": 70,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            -0.07
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          826,
          4,
          121,
          132
        ],
        "x": -40,
        "y": -15,
        "px": 91,
        "py": 29,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          4,
          212,
          87,
          102
        ],
        "x": -28,
        "y": 33,
        "px": 53,
        "py": 23,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          99,
          212,
          80,
          53
        ],
        "x": -10,
        "y": 24,
        "px": 42,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "right-thigh",
        "parent": "body",
        "rect": [
          187,
          212,
          87,
          97
        ],
        "x": 25,
        "y": 44,
        "px": 37,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.018
          ],
          [
            "strike",
            0.05
          ]
        ]
      },
      {
        "id": "right-foot",
        "parent": "right-thigh",
        "rect": [
          282,
          212,
          103,
          89
        ],
        "x": 6,
        "y": 26,
        "px": 38,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.07
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          393,
          212,
          125,
          127
        ],
        "x": 40,
        "y": -15,
        "px": 32,
        "py": 25,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          526,
          212,
          88,
          97
        ],
        "x": 28,
        "y": 33,
        "px": 33,
        "py": 20,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          622,
          212,
          80,
          53
        ],
        "x": 10,
        "y": 24,
        "px": 42,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            0.13
          ]
        ]
      },
      {
        "id": "hammer-handle",
        "parent": "left-hand",
        "rect": [
          710,
          212,
          33,
          157
        ],
        "x": 1,
        "y": 0,
        "px": 8,
        "py": 139,
        "z": 5,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.4
          ]
        ]
      },
      {
        "id": "hammer",
        "parent": "hammer-handle",
        "rect": [
          751,
          212,
          126,
          110
        ],
        "x": 7,
        "y": -65,
        "px": 82,
        "py": 77,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            0.4
          ]
        ]
      }
    ]
  },
  "golem": {
    "url": "./art/guardian-atlases/golem.webp",
    "width": 1024,
    "height": 341,
    "sha256": "432010b0a42354f8e702546152e87557e841f5d7cd193c6474c563dd6ac88246",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          222,
          192
        ],
        "x": 0,
        "y": 0,
        "px": 111,
        "py": 67,
        "z": 1,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.01
          ]
        ]
      },
      {
        "id": "neck",
        "parent": "body",
        "rect": [
          234,
          4,
          105,
          87
        ],
        "x": 0,
        "y": -29,
        "px": 52,
        "py": 39,
        "z": 4,
        "scale": 0.5,
        "motion": [
          [
            "head",
            0.28
          ]
        ]
      },
      {
        "id": "head",
        "parent": "neck",
        "rect": [
          347,
          4,
          142,
          108
        ],
        "x": 0,
        "y": 2,
        "px": 71,
        "py": 103,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.4
          ]
        ]
      },
      {
        "id": "left-thigh",
        "parent": "body",
        "rect": [
          497,
          4,
          87,
          93
        ],
        "x": -25,
        "y": 43,
        "px": 49,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.018
          ],
          [
            "strike",
            -0.05
          ]
        ]
      },
      {
        "id": "left-foot",
        "parent": "left-thigh",
        "rect": [
          592,
          4,
          104,
          93
        ],
        "x": -4,
        "y": 24,
        "px": 72,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            -0.07
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          704,
          4,
          125,
          140
        ],
        "x": -42,
        "y": -15,
        "px": 89,
        "py": 33,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          837,
          4,
          102,
          117
        ],
        "x": -25,
        "y": 33,
        "px": 67,
        "py": 27,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          4,
          204,
          88,
          53
        ],
        "x": -16,
        "y": 27,
        "px": 46,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "right-thigh",
        "parent": "body",
        "rect": [
          100,
          204,
          85,
          93
        ],
        "x": 25,
        "y": 43,
        "px": 38,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.018
          ],
          [
            "strike",
            0.05
          ]
        ]
      },
      {
        "id": "right-foot",
        "parent": "right-thigh",
        "rect": [
          193,
          204,
          103,
          93
        ],
        "x": 4,
        "y": 24,
        "px": 36,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.07
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          304,
          204,
          129,
          133
        ],
        "x": 42,
        "y": -15,
        "px": 38,
        "py": 27,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          441,
          204,
          104,
          111
        ],
        "x": 25,
        "y": 33,
        "px": 35,
        "py": 23,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          553,
          204,
          88,
          53
        ],
        "x": 16,
        "y": 27,
        "px": 46,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            0.13
          ]
        ]
      }
    ]
  },
  "manta": {
    "url": "./art/guardian-atlases/manta.webp",
    "width": 1024,
    "height": 251,
    "sha256": "2f026af5f3fffa060cee7f6c0ace3fa1deee319672dd9d0038a3c255214eab0b",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          196,
          152
        ],
        "x": 0,
        "y": 0,
        "px": 93,
        "py": 61,
        "z": 2,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.025
          ]
        ]
      },
      {
        "id": "head",
        "parent": "body",
        "rect": [
          208,
          4,
          140,
          126
        ],
        "x": 15,
        "y": -10,
        "px": 39,
        "py": 81,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.2
          ]
        ]
      },
      {
        "id": "left-wing",
        "parent": "body",
        "rect": [
          356,
          4,
          150,
          155
        ],
        "x": -25,
        "y": -4,
        "px": 135,
        "py": 119,
        "z": -7,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.7
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-wingtip",
        "parent": "left-wing",
        "rect": [
          514,
          4,
          83,
          124
        ],
        "x": -41.58,
        "y": -26.64,
        "px": 61,
        "py": 65,
        "z": -8,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.4
          ],
          [
            "breath",
            -0.025
          ]
        ]
      },
      {
        "id": "right-wing",
        "parent": "body",
        "rect": [
          605,
          4,
          150,
          155
        ],
        "x": 25,
        "y": -4,
        "px": 14,
        "py": 119,
        "z": -7,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.7
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-wingtip",
        "parent": "right-wing",
        "rect": [
          763,
          4,
          83,
          124
        ],
        "x": 41.58,
        "y": -26.64,
        "px": 21,
        "py": 65,
        "z": -8,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.4
          ],
          [
            "breath",
            0.025
          ]
        ]
      },
      {
        "id": "tail-base",
        "parent": "body",
        "rect": [
          854,
          4,
          103,
          90
        ],
        "x": -14,
        "y": 31,
        "px": 85,
        "py": 13,
        "z": -6,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.65
          ]
        ]
      },
      {
        "id": "tail-tip",
        "parent": "tail-base",
        "rect": [
          4,
          167,
          71,
          80
        ],
        "x": -31,
        "y": 28,
        "px": 58,
        "py": 17,
        "z": -5,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.55
          ]
        ]
      }
    ]
  },
  "roc": {
    "url": "./art/guardian-atlases/roc.webp",
    "width": 1024,
    "height": 370,
    "sha256": "41a025c9e5c2d06c04387e1be22f068b12ae69915096d9eb1736c65818a4f0be",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          201,
          188
        ],
        "x": 0,
        "y": 0,
        "px": 98,
        "py": 51,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.016
          ]
        ]
      },
      {
        "id": "head",
        "parent": "body",
        "rect": [
          213,
          4,
          254,
          184
        ],
        "x": 0,
        "y": -20,
        "px": 119,
        "py": 153,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.35
          ]
        ]
      },
      {
        "id": "left-wing",
        "parent": "body",
        "rect": [
          475,
          4,
          149,
          166
        ],
        "x": -29,
        "y": -9,
        "px": 135,
        "py": 97,
        "z": -7,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.7
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-wingtip",
        "parent": "left-wing",
        "rect": [
          632,
          4,
          90,
          127
        ],
        "x": -40.95,
        "y": -20.34,
        "px": 63,
        "py": 59,
        "z": -8,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.4
          ],
          [
            "breath",
            -0.025
          ]
        ]
      },
      {
        "id": "left-thigh",
        "parent": "body",
        "rect": [
          730,
          4,
          66,
          97
        ],
        "x": -19,
        "y": 44,
        "px": 37,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.018
          ],
          [
            "strike",
            -0.05
          ]
        ]
      },
      {
        "id": "left-foot",
        "parent": "left-thigh",
        "rect": [
          804,
          4,
          79,
          93
        ],
        "x": -3,
        "y": 26,
        "px": 55,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            -0.07
          ]
        ]
      },
      {
        "id": "right-wing",
        "parent": "body",
        "rect": [
          4,
          200,
          149,
          166
        ],
        "x": 29,
        "y": -9,
        "px": 13,
        "py": 97,
        "z": -7,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.7
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-wingtip",
        "parent": "right-wing",
        "rect": [
          161,
          200,
          90,
          127
        ],
        "x": 40.95,
        "y": -20.34,
        "px": 26,
        "py": 59,
        "z": -8,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.4
          ],
          [
            "breath",
            0.025
          ]
        ]
      },
      {
        "id": "right-thigh",
        "parent": "body",
        "rect": [
          259,
          200,
          65,
          97
        ],
        "x": 19,
        "y": 44,
        "px": 29,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.018
          ],
          [
            "strike",
            0.05
          ]
        ]
      },
      {
        "id": "right-foot",
        "parent": "right-thigh",
        "rect": [
          332,
          200,
          78,
          93
        ],
        "x": 3,
        "y": 26,
        "px": 27,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.07
          ]
        ]
      },
      {
        "id": "tail-base",
        "parent": "body",
        "rect": [
          418,
          200,
          105,
          84
        ],
        "x": 0,
        "y": 41,
        "px": 80,
        "py": 13,
        "z": -6,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.65
          ]
        ]
      },
      {
        "id": "tail-tip",
        "parent": "tail-base",
        "rect": [
          531,
          200,
          78,
          84
        ],
        "x": -26,
        "y": 25,
        "px": 61,
        "py": 17,
        "z": -5,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.55
          ]
        ]
      }
    ]
  },
  "mirror": {
    "url": "./art/guardian-atlases/mirror.webp",
    "width": 1024,
    "height": 385,
    "sha256": "af724a7936e047cfb3f4a64461898337e1ba74a4181b170dacda31917ac00ccb",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          210,
          180
        ],
        "x": 0,
        "y": 0,
        "px": 105,
        "py": 51,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.015
          ]
        ]
      },
      {
        "id": "head",
        "parent": "body",
        "rect": [
          222,
          4,
          238,
          186
        ],
        "x": 0,
        "y": -23,
        "px": 117,
        "py": 153,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.35
          ]
        ]
      },
      {
        "id": "left-thigh",
        "parent": "body",
        "rect": [
          468,
          4,
          69,
          91
        ],
        "x": -23,
        "y": 45,
        "px": 40,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            -0.018
          ],
          [
            "strike",
            -0.05
          ]
        ]
      },
      {
        "id": "left-foot",
        "parent": "left-thigh",
        "rect": [
          545,
          4,
          80,
          93
        ],
        "x": -4,
        "y": 23,
        "px": 55,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            -0.07
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          633,
          4,
          96,
          95
        ],
        "x": -36,
        "y": -8,
        "px": 77,
        "py": 22,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          737,
          4,
          73,
          72
        ],
        "x": -26,
        "y": 23,
        "px": 56,
        "py": 21,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          818,
          4,
          55,
          53
        ],
        "x": -17,
        "y": 14,
        "px": 28,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "left-prism",
        "parent": "body",
        "rect": [
          881,
          4,
          133,
          183
        ],
        "x": -42,
        "y": 2,
        "px": 117,
        "py": 105,
        "z": -6,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.52
          ],
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "right-thigh",
        "parent": "body",
        "rect": [
          4,
          198,
          67,
          91
        ],
        "x": 23,
        "y": 45,
        "px": 29,
        "py": 21,
        "z": -4,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.018
          ],
          [
            "strike",
            0.05
          ]
        ]
      },
      {
        "id": "right-foot",
        "parent": "right-thigh",
        "rect": [
          79,
          198,
          78,
          93
        ],
        "x": 4,
        "y": 23,
        "px": 27,
        "py": 23,
        "z": -3,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.07
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          165,
          198,
          99,
          92
        ],
        "x": 36,
        "y": -8,
        "px": 20,
        "py": 20,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          272,
          198,
          76,
          70
        ],
        "x": 26,
        "y": 23,
        "px": 19,
        "py": 19,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          356,
          198,
          55,
          53
        ],
        "x": 17,
        "y": 14,
        "px": 28,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            0.13
          ]
        ]
      },
      {
        "id": "right-prism",
        "parent": "body",
        "rect": [
          419,
          198,
          133,
          183
        ],
        "x": 42,
        "y": 2,
        "px": 15,
        "py": 105,
        "z": -6,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.52
          ],
          [
            "strike",
            0.13
          ]
        ]
      },
      {
        "id": "tail-base",
        "parent": "body",
        "rect": [
          560,
          198,
          130,
          77
        ],
        "x": 12,
        "y": 43,
        "px": 23,
        "py": 13,
        "z": -6,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.65
          ]
        ]
      },
      {
        "id": "tail-tip",
        "parent": "tail-base",
        "rect": [
          698,
          198,
          114,
          67
        ],
        "x": 39,
        "y": 21,
        "px": 18,
        "py": 63,
        "z": -5,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.55
          ]
        ]
      }
    ]
  },
  "sorcerer": {
    "url": "./art/guardian-atlases/sorcerer.webp",
    "width": 1024,
    "height": 356,
    "sha256": "f7d47bb64da2c1b0218565b09bad7a28f0a7b8ec76c3e8b190d9717528c98ae8",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          232,
          244
        ],
        "x": 0,
        "y": 0,
        "px": 119,
        "py": 59,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.014
          ]
        ]
      },
      {
        "id": "head",
        "parent": "body",
        "rect": [
          244,
          4,
          228,
          184
        ],
        "x": 0,
        "y": -22,
        "px": 113,
        "py": 155,
        "z": 6,
        "scale": 0.5,
        "motion": [
          [
            "head",
            1.35
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          480,
          4,
          104,
          112
        ],
        "x": -36,
        "y": -9,
        "px": 79,
        "py": 24,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.75
          ],
          [
            "hit",
            -0.08
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "left-upper",
        "rect": [
          592,
          4,
          81,
          76
        ],
        "x": -25,
        "y": 29,
        "px": 58,
        "py": 52,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.12
          ]
        ]
      },
      {
        "id": "left-hand",
        "parent": "left-lower",
        "rect": [
          681,
          4,
          65,
          53
        ],
        "x": -16,
        "y": -13,
        "px": 34,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            -0.13
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          754,
          4,
          107,
          108
        ],
        "x": 36,
        "y": -9,
        "px": 26,
        "py": 21,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.75
          ],
          [
            "hit",
            0.08
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "right-upper",
        "rect": [
          869,
          4,
          78,
          77
        ],
        "x": 25,
        "y": 29,
        "px": 20,
        "py": 52,
        "z": -1,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.12
          ]
        ]
      },
      {
        "id": "right-hand",
        "parent": "right-lower",
        "rect": [
          955,
          4,
          65,
          53
        ],
        "x": 16,
        "y": -13,
        "px": 34,
        "py": 18,
        "z": 0,
        "scale": 0.5,
        "motion": [
          [
            "strike",
            0.13
          ]
        ]
      },
      {
        "id": "orb",
        "parent": "right-hand",
        "rect": [
          4,
          256,
          94,
          96
        ],
        "x": 4,
        "y": -15,
        "px": 45,
        "py": 92,
        "z": 7,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.38
          ],
          [
            "head",
            0.7
          ]
        ]
      }
    ]
  },
  "kraken": {
    "url": "./art/guardian-atlases/kraken.webp",
    "width": 1024,
    "height": 374,
    "sha256": "f1585daaf3c52baaed0d0dd86eb5967bdf0c72448dcf5f15344527e4b836cffe",
    "parts": [
      {
        "id": "body",
        "parent": null,
        "rect": [
          4,
          4,
          206,
          242
        ],
        "x": 0,
        "y": 0,
        "px": 103,
        "py": 167,
        "z": 2,
        "scale": 0.5,
        "motion": [
          [
            "breath",
            0.022
          ]
        ]
      },
      {
        "id": "crown",
        "parent": "body",
        "rect": [
          218,
          4,
          202,
          104
        ],
        "x": 0,
        "y": -32,
        "px": 101,
        "py": 83,
        "z": 7,
        "scale": 0.5,
        "motion": [
          [
            "head",
            0.9
          ],
          [
            "breath",
            0.03
          ]
        ]
      },
      {
        "id": "left-wing",
        "parent": "body",
        "rect": [
          428,
          4,
          70,
          108
        ],
        "x": -47,
        "y": -29,
        "px": 65,
        "py": 65,
        "z": 1,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            -0.5
          ],
          [
            "strike",
            -0.1
          ]
        ]
      },
      {
        "id": "left-upper",
        "parent": "body",
        "rect": [
          506,
          4,
          122,
          196
        ],
        "x": -33,
        "y": 32,
        "px": 113,
        "py": 169,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.5
          ],
          [
            "tail",
            -0.18
          ]
        ]
      },
      {
        "id": "left-lower",
        "parent": "body",
        "rect": [
          636,
          4,
          166,
          116
        ],
        "x": -17,
        "y": 34,
        "px": 137,
        "py": 11,
        "z": 4,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.42
          ],
          [
            "strike",
            -0.16
          ]
        ]
      },
      {
        "id": "right-wing",
        "parent": "body",
        "rect": [
          810,
          4,
          70,
          108
        ],
        "x": 47,
        "y": -29,
        "px": 5,
        "py": 65,
        "z": 1,
        "scale": 0.5,
        "motion": [
          [
            "wing",
            0.5
          ],
          [
            "strike",
            0.1
          ]
        ]
      },
      {
        "id": "right-upper",
        "parent": "body",
        "rect": [
          888,
          4,
          122,
          196
        ],
        "x": 33,
        "y": 32,
        "px": 9,
        "py": 169,
        "z": -2,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            0.5
          ],
          [
            "tail",
            0.18
          ]
        ]
      },
      {
        "id": "right-lower",
        "parent": "body",
        "rect": [
          4,
          254,
          166,
          116
        ],
        "x": 17,
        "y": 34,
        "px": 29,
        "py": 11,
        "z": 4,
        "scale": 0.5,
        "motion": [
          [
            "arm",
            -0.42
          ],
          [
            "strike",
            0.16
          ]
        ]
      },
      {
        "id": "tail-base",
        "parent": "body",
        "rect": [
          178,
          254,
          84,
          108
        ],
        "x": 0,
        "y": 37,
        "px": 45,
        "py": 9,
        "z": 5,
        "scale": 0.5,
        "motion": [
          [
            "tail",
            0.5
          ],
          [
            "breath",
            0.02
          ]
        ]
      }
    ]
  }
});
