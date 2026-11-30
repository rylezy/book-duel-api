# Book Duel diagrams

These diagrams describe the implemented Book Duel API.

| Diagram | Purpose | Image | Editable source |
|---|---|---|---|
| Use case | Actors and available operations. | [PNG](use-case.png) | [PlantUML](use-case.puml) |
| Class | Sequelize models, attributes, and relationships. | [PNG](class.png) | [PlantUML](class.puml) |
| Sequence | Answer submission, validation, transactions, and errors. | [PNG](sequence.png) | [PlantUML](sequence.puml) |
| Activity | Gameplay progression, ending, and completion rules. | [PNG](activity.png) | [PlantUML](activity.puml) |
| ERD | Database tables, foreign keys, nullability, and uniqueness. | [PNG](erd.png) | [PlantUML](erd.puml) |
| Architecture | Clients, application layers, database, uploads, and deployment. | [PNG](architecture.png) | [PlantUML](architecture.puml) |

## Updating a diagram

1. Edit its .puml source.
2. Render the source using PlantUML.
3. Export the PNG using the same filename.
4. Check that labels and relationships are readable.
5. Commit the source and exported image together.

Exact SQL types, defaults, and constraints are documented in
[the data dictionary](../data-dictionary.md).