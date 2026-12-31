<p align="center">
  <a href="https://github.com/falihinlabs/cn">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/falihinlabs/cn/main/.github/assets/cn-dark.svg">
      <img alt="Falihin Labs cn" src="https://raw.githubusercontent.com/falihinlabs/cn/main/.github/assets/cn-light.svg" width="200">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@falihinlabs/cn"><img alt="npm version" src="https://img.shields.io/npm/v/@falihinlabs/cn?style=flat-square&logo=npm&logoColor=CB3837&color=15171C"></a>
</p>

# @falihinlabs/cn

Joins class names and resolves Tailwind CSS v4 conflicts. It replaces `clsx` and `tailwind-merge` in one package without dependencies.

```ts
import { cn } from "@falihinlabs/cn";

cn("px-2 py-1", isActive && "bg-blue-600", { "text-white": isActive }); // "px-2 py-1 bg-blue-600 text-white"
cn("p-2 text-sm", "p-4"); // "text-sm p-4"
```

## Install

```bash
npm install @falihinlabs/cn
```

It runs in browsers and in Node.js 20 or newer, with any framework.

## Behavior

- Strings, numbers, arrays and objects are joined as in `clsx`. Falsy values are skipped.
- When two Tailwind classes set the same thing under the same variants, the last one stays. The tests compare the result with `tailwind-merge` 3.7.3 on more than 100,000 class lists.
- Other class names are kept as they are.

Custom themes and class prefixes are not supported yet. Use `tailwind-merge` if you need them.

## Size

7.2 kB minified and gzipped. `clsx` 2.1.1 with `tailwind-merge` 3.7.3 is 9.0 kB, bundled the same way with esbuild.

## Speed

Median time per call on a laptop, `cn` against `clsx` + `tailwind-merge`. Times vary with the browser and the list. Run `npm run build` and `npm run bench` for the Node.js numbers.

| Call | Node.js 24 | Chrome |
| --- | ---: | ---: |
| Base, condition and `className`, repeated | 39 ns, was 620 ns | 53 ns, was 143 ns |
| The same single list again | 50 ns, was 54 ns | not measured |
| A list never seen before | 3.5 µs, was 14 µs | 3.0 µs, was 5.0 µs |

## Security

- No runtime dependencies and no install scripts.
- Input is handled in linear time, so long class names cannot stall a page.
- Caches have a fixed size, and only an object's own keys are read.

`cn` does not escape HTML. Let your framework write the `class` attribute, and do not build HTML strings from its result.

Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Falihin Labs. The class tables come from tailwind-merge; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
