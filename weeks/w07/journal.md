---
title: Experiment 02
date: 2026-09-14
week: 1
tags:
  - image
  - prompting
  - experiment
  - research
publish: true
---

## Week 7

This week i researched some sources to use, after the feedback and ideas of last week.

At first i struggled to find the right definition for the art references, from which i wanted to draw inspiration from

https://graphics.stanford.edu/~niloy/research/shadowArt/shadowArt_sigA_09.html
https://www.cg.tuwien.ac.at/research/publications/2018/Birsak2018-SA/
https://en.wikipedia.org/wiki/Ambigram
https://p5js.org/reference/p5/ortho/

But after some help i finally landed on the correct name: anamorphic Sculptures. With this knowledge in tow i gathered some more inspirational artists and their artwork, and implemented further prototypes to visualize the physical art in a virtual space.

In collaboration with Claude i created an pretty good Version of the anamorphic Eye by **Michael Murphy**, which plays with perceptual shifts to display an image from the right angle:

![[AnamorphicEye.png|591]]
![[AnamorphicEye2.png|589]]
https://www.fineprintart.com/anamorphic-sculptures-by-michael-murphy/

![[weeks/w07/sketches/Anamorphic Sculptures/index.html|index]]

The Resulting imagery, while not the exact result i envisioned for my final project, does show the options and capabilities when working in a 3D space inside P5.js

As a further trial i also uploaded images to be displayed in this anamorphic view. To properly display different images, i had to tweek some variable values to properly register bright and dark spots, and to increase or decrease the amount of points displayed:

![[weeks/w07/sketches/Anamorphic Sculptures V2/index.html|index]]

All that was now left is to combine this newly found feature with the work of my previous weeks to combine a 3D structure, like a cube, and implement different images through anamorphic structures based on the viewpoint of each side.
