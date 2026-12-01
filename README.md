# Computer Configuration Module

The module lets an authenticated user select a CPU, motherboard, RAM, GPU, storage device, and PSU from the Firestore `components` collection. It checks known compatibility constraints and calculates the selected parts' total using their catalog prices.

## Run locally

```sh
npm install
npm run dev
npm test
```

The Firebase project configuration is in `src/firebase/config.js`. Email/password sign-in must be enabled in Firebase Authentication, and the app's domains must be authorized in Firebase.

## Component catalog

Each document in `components` should include:

- `name` (or `model`), `category`, `brand`, and numeric `price`
- Specifications either at the document root or in a `specs` object

Use these category values (aliases such as `Processor`, `Mainboard`, `Memory`, `Graphics Card`, and `Power Supply` are also recognized):

| Category | Specifications used for validation |
| --- | --- |
| CPU | `socket`, `tdpWatts` |
| Motherboard | `socket`, `memoryType` (or `supportedMemoryTypes`), `pcieSlots`, `supportedStorageInterfaces`, optional `maxMemoryGb` |
| RAM | `memoryType`, `capacityGb` |
| GPU | `pcieInterface`, `powerDrawWatts`, optional `recommendedPsuWatts` |
| Storage | `storageInterface`, `capacityGb` |
| PSU | `wattage` |

For example:

```json
{
  "name": "Example processor",
  "category": "CPU",
  "brand": "Example",
  "price": 25000,
  "specs": {
    "socket": "AM5",
    "tdpWatts": 65
  }
}
```

Compatibility checks only make definitive claims when the relevant specifications exist. Missing specifications appear as review warnings; they are not treated as proof that parts are compatible. Power-supply headroom is a recommendation based on listed CPU/GPU power, not a guarantee of system stability.

Configure Firestore security rules for authenticated catalog reads and for any other data the wider sales system uses. The module does not replace the project's existing security rules.
