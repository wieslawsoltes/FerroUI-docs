// The table of contents of the documentation: each group is a sidebar section and a card of the
// topic directory, each item a [title, slug] pair. Every authored page must appear here (the
// verifier checks it); a page that moves keeps its old address in the version's redirects.json.
export interface TopicGroup {
  id: string;
  pillar: 'foundations' | 'building-ui' | 'controls-theming' | 'rendering-platforms' | 'tools-reference';
  title: string;
  description: string;
  items: [string, string][];
}

export const pillars = [
  { id: 'foundations', label: 'Foundations', description: 'Install, architecture, and core framework concepts' },
  { id: 'building-ui', label: 'Building UI', description: 'Declarative Rust, compiled XAML, data, and reactive state' },
  { id: 'controls-theming', label: 'Controls & Theming', description: '300+ controls, five themes, text, and accessibility' },
  { id: 'rendering-platforms', label: 'Rendering & Platforms', description: 'GPU backends, desktop, mobile, browser, and headless' },
  { id: 'tools-reference', label: 'Tools, Interop & Reference', description: 'C ABI, DevTools, designer, performance, releases, and APIs' },
] as const;

const sharedTopics: TopicGroup[] = [
  {
    id: 'getting-started',
    pillar: 'foundations',
    title: 'Get started',
    description: 'Install FerroUI, run a sample, and create your first application in declarative Rust or XAML.',
    items: [
      ['Install & run', 'start/installation'],
      ['Your first application', 'start/first-application'],
      ['Tutorial: To-Do app', 'guides/todo-tutorial'],
      ['Project templates', 'start/templates'],
      ['Declarative Rust or XAML?', 'start/choose-ui'],
      ['Interactive playground', 'start/playground'],
    ],
  },
  {
    id: 'how-it-works',
    pillar: 'foundations',
    title: 'How it works',
    description: 'What FerroUI is, why it is built the way it is, its architecture, and the patterns it supports.',
    items: [
      ['Introduction', 'overview/introduction'],
      ['Why FerroUI', 'overview/why-ferroui'],
      ['Architecture', 'overview/architecture'],
      ['Inside the framework', 'overview/internals'],
      ['Programming patterns', 'overview/patterns'],
      ['Status & support', 'overview/status'],
    ],
  },
  {
    id: 'concepts',
    pillar: 'foundations',
    title: 'Concepts',
    description: 'The object model, properties, layout, input, styling, resources, binding, threads, and rendering that every view builds on.',
    items: [
      ['Application model', 'concepts/application-model'],
      ['Objects & properties', 'concepts/properties'],
      ['Layout & sizing', 'concepts/layout'],
      ['Input & routed events', 'concepts/input'],
      ['Styles & templates', 'concepts/styling'],
      ['Resources', 'concepts/resources'],
      ['Data binding', 'concepts/binding'],
      ['Threads & the dispatcher', 'concepts/threading'],
      ['Rendering & the compositor', 'concepts/compositor'],
      ['Custom drawing & GPU interop', 'concepts/custom-drawing'],
    ],
  },
  {
    id: 'declarative',
    pillar: 'building-ui',
    title: 'Declarative Rust UI',
    description: 'Write views with builders or rsx!, signals, and React-like components with hooks.',
    items: [
      ['Builders, rsx! & signals', 'declarative/overview'],
      ['Components & hooks', 'declarative/components'],
      ['Typed forms', 'declarative/typed-forms'],
      ['Lists, async data & routing', 'declarative/patterns'],
      ['Styles, themes & motion', 'declarative/styling'],
      ['Hot reload & inspector', 'declarative/tools'],
      ['Coming from React', 'declarative/react'],
    ],
  },
  {
    id: 'xaml',
    pillar: 'building-ui',
    title: 'Compiled XAML',
    description: 'Write views in XAML that the build compiles to Rust, with code-behind and x:Bind, and combine them with components.',
    items: [
      ['Write XAML', 'xaml/overview'],
      ['Compile or load XAML', 'xaml/compilation'],
      ['Classes & code-behind', 'xaml/code-behind'],
      ['Compiled bindings & x:Bind', 'xaml/x-bind'],
      ['Components with XAML', 'declarative/xaml-interop'],
    ],
  },
  {
    id: 'data',
    pillar: 'building-ui',
    title: 'Data & actions',
    description: 'Connect view models, commands, forms, lists, navigation, and asynchronous work.',
    items: [
      ['MVVM & view models', 'guides/mvvm'],
      ['Commands & buttons', 'guides/commands'],
      ['Forms & validation', 'guides/forms'],
      ['Lists & collections', 'guides/collections'],
      ['Navigation', 'guides/navigation'],
      ['Dialogs, file pickers & notifications', 'guides/dialogs-and-files'],
      ['Clipboard, drag-and-drop & system', 'guides/clipboard-and-dnd'],
      ['Async work & UI updates', 'guides/async'],
      ['Subscription lifetimes', 'guides/subscriptions'],
    ],
  },
  {
    id: 'reactive',
    pillar: 'building-ui',
    title: 'Reactive & MVVM libraries',
    description: 'Rx, DynamicData, ReactiveUI, Splat, and dependency injection.',
    items: [
      ['Rx, DynamicData & ReactiveUI', 'reactive/overview'],
      ['ReactiveUI views & routing', 'reactive/reactiveui'],
      ['Static View Locator', 'reactive/static-view-locator'],
      ['Dependency injection & Splat', 'reactive/dependency-injection'],
    ],
  },
  {
    id: 'controls',
    pillar: 'controls-theming',
    title: 'Controls',
    description: 'Find a control, and use the libraries built on the control set.',
    items: [
      ['Control gallery', 'controls'],
      ['Controls by category', 'catalog/overview'],
      ['Choose a control', 'guides/choosing-controls'],
      ['WinUI controls', 'catalog/winui'],
      ['Text & rich text', 'catalog/text'],
      ['TreeDataGrid', 'catalog/treedatagrid'],
      ['ItemsRepeater', 'catalog/repeater'],
      ['Charts', 'catalog/charts'],
      ['Color picker', 'catalog/color-picker'],
      ['Inking', 'catalog/inking'],
      ['Video, camera & QR', 'catalog/media'],
      ['3D', 'catalog/3d'],
      ['Code editor', 'catalog/code-editor'],
      ['Docking', 'catalog/dock'],
      ['Ribbon', 'catalog/ribbon'],
      ['On-screen keyboard', 'catalog/keyboard'],
      ['Custom controls', 'catalog/custom-controls'],
    ],
  },
  {
    id: 'theming',
    pillar: 'controls-theming',
    title: 'Theming',
    description: 'The five themes, light, dark, and high contrast, theme trimming, effects, and animations.',
    items: [
      ['Themes', 'theming/themes'],
      ['Theme trimming', 'theming/trimming'],
      ['Effects & materials', 'theming/effects'],
      ['Animations & visual states', 'theming/animations'],
    ],
  },
  {
    id: 'text',
    pillar: 'controls-theming',
    title: 'Text',
    description: 'Fonts and web fonts, shaping and rendering, and prepared text.',
    items: [
      ['Fonts & web fonts', 'text/fonts'],
      ['Shaping & rendering', 'text/shaping'],
      ['Prepared text', 'text/prepared-text'],
    ],
  },
  {
    id: 'features',
    pillar: 'controls-theming',
    title: 'Behaviors, localization & accessibility',
    description: 'Attach interactions, translate the interface, and support every user.',
    items: [
      ['Behaviors & interactions', 'behaviors/overview'],
      ['Localization', 'localization/overview'],
      ['Keyboard & accessibility', 'accessibility/overview'],
    ],
  },
  {
    id: 'rendering',
    pillar: 'rendering-platforms',
    title: 'Rendering',
    description: 'Choose a renderer: Skia, Vello, Quartz, or Direct2D.',
    items: [
      ['Choose a renderer', 'rendering/overview'],
      ['Skia', 'rendering/skia'],
      ['Vello', 'rendering/vello'],
      ['Quartz', 'rendering/quartz'],
      ['Direct2D', 'rendering/direct2d'],
    ],
  },
  {
    id: 'platforms',
    pillar: 'rendering-platforms',
    title: 'Platforms',
    description: 'Run and ship on macOS, Windows, Linux, iOS, Android, the browser, and without a screen.',
    items: [
      ['Desktop overview', 'platforms/desktop'],
      ['macOS', 'platforms/macos'],
      ['Windows', 'platforms/windows'],
      ['Linux', 'platforms/linux'],
      ['iOS', 'platforms/ios'],
      ['Android', 'platforms/android'],
      ['Browser & WebAssembly', 'platforms/browser'],
      ['Headless & VNC', 'platforms/headless'],
    ],
  },
  {
    id: 'interop',
    pillar: 'tools-reference',
    title: 'Interop',
    description: 'Use FerroUI from C and other languages through its C ABI.',
    items: [
      ['The C ABI', 'interop/c-abi'],
      ['Other languages', 'interop/languages'],
      ['Custom controls & shipping', 'interop/custom-controls'],
    ],
  },
  {
    id: 'tools',
    pillar: 'tools-reference',
    title: 'Tools',
    description: 'Inspect, reload, test, and diagnose a running application, and edit XAML visually.',
    items: [
      ['Developer tools', 'tools/devtools'],
      ['Chrome DevTools Protocol (CDP)', 'tools/cdp'],
      ['MCP & automation', 'tools/mcp'],
      ['Hot reload', 'tools/hot-reload'],
      ['Visual designer', 'tools/designer'],
      ['Testing', 'tools/testing'],
      ['Troubleshooting', 'tools/troubleshooting'],
    ],
  },
  {
    id: 'performance',
    pillar: 'tools-reference',
    title: 'Size & performance',
    description: 'Build profiles, panic strategy, binary size, and measuring an application.',
    items: [
      ['Build profiles', 'performance/build-profiles'],
      ['Build speed & fast iteration', 'performance/build-speed'],
      ['Binary size', 'performance/size'],
      ['Measure performance & size', 'performance/measure'],
    ],
  },
  {
    id: 'whats-new',
    pillar: 'tools-reference',
    title: 'What’s new',
    description: 'Read what each FerroUI release added, how to use it, and how to migrate.',
    items: [
      ['All releases', 'releases/history'],
      ['What’s new in 0.6', 'releases/whats-new'],
      ['What’s new in 0.5', 'releases/whats-new/0-5'],
      ['What’s new in 0.4', 'releases/whats-new/0-4'],
      ['What’s new in 0.3', 'releases/whats-new/0-3'],
      ['What’s new in 0.2', 'releases/whats-new/0-2'],
      ['What’s new in 0.1', 'releases/whats-new/0-1'],
    ],
  },
  {
    id: 'reference',
    pillar: 'tools-reference',
    title: 'Reference & releases',
    description: 'Look up public APIs and crates, check version guarantees, and read where FerroUI comes from.',
    items: [
      ['Public Rust API', 'api'],
      ['Control reference', 'controls/reference'],
      ['Crate index', 'reference/crates'],
      ['Versions & migration', 'releases/versions'],
      ['Release policy', 'releases/policy'],
      ['Origins & attribution', 'start/origins'],
      ['Contribute to the docs', 'tools/contributing'],
    ],
  },
];

// Releases keep only the pages that apply to them; `next` adds guides for features landed on main
// toward 0.7.0 (ProGPU and C ABI host-driven embedding).
// The memory and resource lifetimes section, documented for `next` only.
const memoryTopics: TopicGroup = {
  id: 'memory',
  pillar: 'foundations',
  title: 'Memory & resource lifetimes',
  description: 'How controls, images, GPU textures, subscriptions, and platform resources are owned and released, and how to keep memory bounded.',
  items: [
    ['Overview', 'memory/overview'],
    ['Ownership of controls & objects', 'memory/ownership'],
    ['Images & bitmaps', 'memory/images'],
    ['Events, bindings & subscriptions', 'memory/subscriptions'],
    ['Lists & navigation', 'memory/lists-and-navigation'],
    ['GPU memory & text caches', 'memory/gpu-and-text'],
    ['Media, web views & platform', 'memory/media-and-platform'],
    ['Diagnose leaks & growth', 'memory/diagnostics'],
    ['Coming from .NET', 'memory/from-dotnet'],
  ],
};

const dotnetShimsTopics: TopicGroup = {
  id: 'dotnet-shims',
  pillar: 'tools-reference',
  title: '.NET 11 Avalonia & SkiaSharp shims',
  description: '100% API- and binary-compatible Avalonia 12.2.1 and SkiaSharp v3/v4 + Graphite NuGet packages powered by FerroUI.',
  items: [
    ['Overview & quickstart', 'dotnet/overview'],
    ['Architecture & shared-memory C ABI', 'dotnet/architecture'],
    ['Avalonia 12.2.1 shim, backends & crates', 'dotnet/avalonia-shim'],
    ['SkiaSharp v3/v4 & Skia Graphite shim', 'dotnet/skiasharp-shim'],
    ['NuGet packages & multi-platform native packaging', 'dotnet/packages-and-native'],
    ['Benchmarks, compatibility & verification', 'dotnet/benchmarks-and-verification'],
  ],
};

export function topicsFor(version: string): TopicGroup[] {
  if (version !== 'next') return sharedTopics;
  return sharedTopics
    .flatMap((group) => {
      if (group.id === 'concepts') return [group, memoryTopics];
      if (group.id === 'interop') return [group, dotnetShimsTopics];
      return [group];
    })
    .map((group) => {
      if (group.id === 'rendering') {
        return {
          ...group,
          description: 'Choose a renderer: Skia, Vello, ProGPU, Quartz, or Direct2D.',
          items: [
            ['Choose a renderer', 'rendering/overview'],
            ['Skia', 'rendering/skia'],
            ['Vello', 'rendering/vello'],
            ['ProGPU', 'rendering/progpu'],
            ['Quartz', 'rendering/quartz'],
            ['Direct2D', 'rendering/direct2d'],
          ],
        };
      }
      if (group.id === 'interop') {
        return {
          ...group,
          description: 'Use FerroUI from C and other languages through its C ABI, or embed views in a host window or Flutter app.',
          items: [...group.items, ['Host-driven loop & embedding', 'interop/embedding']],
        };
      }
      return group;
    });
}

export const primaryNav: Array<{ label: string; slug: string; match: string[] }> = [
  { label: 'Get started', slug: 'start/first-application', match: ['start', 'overview'] },
  { label: 'Guides', slug: 'topics', match: ['topics', 'concepts', 'memory', 'declarative', 'xaml', 'guides', 'reactive', 'theming', 'text', 'behaviors', 'localization', 'accessibility', 'tools', 'performance', 'releases', 'reference'] },
  { label: 'Controls', slug: 'controls', match: ['controls', 'catalog'] },
  { label: 'Rendering', slug: 'rendering/overview', match: ['rendering', 'platforms'] },
  { label: 'Interop', slug: 'interop/c-abi', match: ['interop', 'dotnet'] },
  { label: 'Playground', slug: 'start/playground', match: ['start/playground'] },
  { label: 'API', slug: 'api', match: ['api'] },
];

export const commonTasks: [string, string, string][] = [
  ['Write a component', 'declarative/components', 'rsx!, hooks, signals, reconciler'],
  ['Compile XAML to Rust', 'xaml/overview', 'Views, code-behind, and x:Bind'],
  ['Bind state & commands', 'concepts/binding', 'Signals, bindings, and actions'],
  ['Display a data grid or list', 'catalog/treedatagrid', 'TreeDataGrid, ItemsRepeater, templates'],
  ['Theme & animate controls', 'theming/animations', '5 themes, transitions, visual states'],
  ['Pick a rendering backend', 'rendering/overview', 'Skia, Vello, Quartz, Direct2D'],
  ['Ship to Browser / WASM', 'platforms/browser', 'Emscripten, WebGL, WebGPU, packaging'],
  ['Call FerroUI from C / other languages', 'interop/c-abi', 'C ABI, bindings, custom controls'],
  ['Inspect & shrink binary size', 'performance/size', 'Profiles, theme trimming, measurements'],
];
