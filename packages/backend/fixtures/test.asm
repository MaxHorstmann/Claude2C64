; Phase 1 verification fixture.
; BASIC stub "10 SYS 2061" launcher followed by a border-color-cycling loop.
*=$0801
        .word (+), 2020
        .null $9e, format("2061")
+       .word 0
*=$080d
        lda #$00
        sta $d020
loop    inc $d020
        jmp loop
