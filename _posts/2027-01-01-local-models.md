---
layout: post
title: "Open AI Models for Your PC"
description: "The catalogue of open AI models that run on your own computer, with the RAM each one needs."
date: 2027-01-01
categories: [ai, catalogue]
image: /assets/img/local-models.webp
ref: local-models
feed:
  excerpt_only: true
---

An AI model can run on your own computer: no account, no subscription, and your data stays at home. What decides which ones is mostly memory. Choose the RAM you have to see what fits.

{% include models.html %}

## How the RAM is estimated

The model has to fit in memory along with everything else: download size × 1.1, plus 4 GB for the system, rounded up to a common amount of RAM. It is an estimate, not a measurement, and long conversations or documents need more.

Without a graphics card, large models do run, but slowly.

## What is listed

- **The models of the Ollama library**, a tool that downloads and runs them with one command, such as `ollama run gemma3:4b`. Hugging Face hosts many more.
- **One version per size**, usually compressed to about 4 bits per parameter.
- **Up to 128 GB of RAM.** Larger models are left out, as are those that only run on a Mac or in the cloud.

## Open does not always mean open source

The weights of all these models can be downloaded, but some licences restrict what you may do with them, commercial use for instance. Read the licence first, especially where the table says "Not stated".
