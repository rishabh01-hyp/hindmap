---
name: Hindmap
description: A road-trip atlas for multiday journeys.
colors:
  canvas: "#edf1ee"
  surface: "#fafcf9"
  text: "#172822"
  route: "#ff8a61"
  action: "#ff6745"
typography:
  title:
    fontFamily: "Barlow Condensed"
    fontWeight: 700
  body:
    fontFamily: "Figtree"
    fontSize: "1rem"
    lineHeight: 1.55
rounded:
  control: "8px"
  panel: "14px"
spacing:
  small: "8px"
  medium: "16px"
---

# Hindmap design

## Overview

An orange route trace links the dark atlas to a light planner. The header uses a generated image of an imagined Ladakh road at dawn. [Header artwork](code/frontend/src/ladakh-dawn.webp)

## Colors

Signal orange identifies the selected route and main actions. Fuel, rest, and stays use amber, blue, and green with icons and labels. [Tokens](code/frontend/src/tokens.css)

## Typography

Use Barlow Condensed for the corridor title and Figtree for controls. Keep units visible.

## Layout

Put the map first, with a setup rail to its right. On phones, keep the selected day when switching views.

## Components

Trace changed routes from start to finish and ease map zoom and fit. Briefly stagger itinerary rows on a day change. Paint final states immediately when reduced motion is enabled.
