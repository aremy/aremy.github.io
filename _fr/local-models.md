---
title: "Des modèles d'IA ouverts pour votre PC"
description: "Le catalogue des modèles d'IA ouverts qui tournent sur votre ordinateur, avec la RAM nécessaire à chacun."
date: 2027-01-01
image: /assets/img/local-models.webp
ref: local-models
---

Un modèle d'IA peut tourner sur votre propre ordinateur : sans compte, sans abonnement, et vos données restent chez vous. C'est surtout la mémoire qui décide lesquels. Choisissez la RAM dont vous disposez pour voir ce qui convient.

{% include models.html %}

## Comment la RAM est estimée

Le modèle doit tenir en mémoire avec tout le reste : taille du téléchargement × 1,1, plus 4 Go pour le système, arrondis à une quantité de RAM courante. C'est une estimation, pas une mesure, et les longues conversations ou les longs documents en demandent plus.

Sans carte graphique, les gros modèles tournent, mais lentement.

## Ce qui est listé

- **Les modèles de la bibliothèque Ollama**, un outil qui les télécharge et les lance en une commande, comme `ollama run gemma3:4b`. Hugging Face en héberge bien plus.
- **Une version par taille**, le plus souvent compressée à environ 4 bits par paramètre.
- **Jusqu'à 128 Go de RAM.** Les modèles plus gros sont écartés, comme ceux qui ne tournent que sur Mac ou dans le cloud.

## Ouvert ne veut pas toujours dire open source

Les poids de tous ces modèles se téléchargent, mais certaines licences limitent ce qu'on peut en faire, l'usage commercial par exemple. Lisez la licence avant, surtout quand le tableau indique « Non précisée ».
