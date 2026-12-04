import "dotenv/config";

import { indexCatalog, indexSkus } from "../src/lib/search/engine";

const skus = process.argv.slice(2).filter((arg) => !arg.startsWith("-"));
const result = skus.length > 0 ? await indexSkus(skus) : { indexed: await indexCatalog(), removed: 0 };
console.log(JSON.stringify(result));
