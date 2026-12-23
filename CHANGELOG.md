# @daformat/react-number-flow-input

## 1.1.4

### Patch Changes

- (fix): Remove the digit wheels of a roll whose transition never started (for example when the input is hidden while the roll is set up) once their animation window has passed, keep the caret in place when a deferred caret restore from an earlier keystroke fires after a faster one, and keep an ancestor's inline `!important` transform priority when it is temporarily neutralised during measurement

## 1.1.3

### Patch Changes

- abc93c6: (fix): Fix parent transform transitions getting stuck while digits animate, and barrel wheels lingering when the input is hidden mid-animation

## 1.1.2

### Patch Changes

- be71970: (feat): Always accept both . and , as decimal separator when typing or pasting

## 1.1.1

### Patch Changes

- a1cdfbf: (feat): Allow both number | string value / defaultValue

## 1.1.0

### Minor Changes

- 716a3ca: (feat): Add onChangeText and allow passing custom formatter through the format prop

## 1.0.13

### Patch Changes

- 8102ec2: (chore): Make contenteditable plaintext-only

## 1.0.12

### Patch Changes

- 5583395: (chore): Forward data-testid to the contenteditable element

## 1.0.11

### Patch Changes

- 6890315: (chore): Rename changes to diff

## 1.0.10

### Patch Changes

- 2b4a2a9: chore: add exports field for better rspack support

## 1.0.9

### Patch Changes

- 0a8edd7: docs: update docs

## 1.0.8

### Patch Changes

- 7cda620: feat: add animateOnValueChange prop

## 1.0.7

### Patch Changes

- cee874c: fix: sweep settled wheels on rerender

## 1.0.6

### Patch Changes

- eda2f9b: fix: don't create a wheel when going from 0 to 0

## 1.0.5

### Patch Changes

- e40beb7: fix: harden transition end listeners

## 1.0.4

### Patch Changes

- 03fca8b: fix: improve separator handling and hot swapping locale

## 1.0.3

### Patch Changes

- 44bd2cd: fix: input type, remove dead code

## 1.0.2

### Patch Changes

- bcd392f: feat: prevent large paints when possible

## 1.0.1

### Patch Changes

- 616be99: fix: prevent animating when replacing with same digit

## 1.0.0

### Major Changes

- e3850af: Initial release
