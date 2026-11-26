'use client';

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/utils';

const McTabsListVariants = cva(
  'group/tabs-list flex flex-row bg-muted rounded-lg p-[3px] size-fit data-[orientation=vertical]:flex-col',
  {
    variants: {
      variant: {
        horizontal: '',
        vertical: 'flex-col',
        line: 'w-full gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0',
      },
    },
  }
);

function McTabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-2 data-[orientation=vertical]:flex-row', className)}
      {...props}
    />
  );
}

function McTabsList({
  className,
  variant,
  ...props
}: TabsPrimitive.List.Props &
  VariantProps<typeof McTabsListVariants> & {
    /**
     * `line`: tabs on a rule, the active one underlined. `vertical` is legacy: it only changes the layout,
     * so set `orientation="vertical"` on `McTabs` instead, which also switches keyboard navigation to ArrowUp/ArrowDown.
     */
    variant?: 'horizontal' | 'vertical' | 'line' | null;
  }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant ?? undefined}
      className={cn(McTabsListVariants({ variant }), className)}
      {...props}
    />
  );
}

function McTabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        // A row, so a count or icon sits beside the label instead of stacking under it.
        'flex flex-row items-center justify-center min-h-11 min-w-19.5 px-2 py-1 rounded-md gap-2 paragraph-sm font-medium text-muted-foreground bg-transparent',
        'data-active:bg-accent',
        'data-active:ring-1 data-active:ring-inset data-active:ring-border',
        'data-active:text-accent-foreground',
        // An outline, not a ring: the active tab's ring utilities would hide a focus ring.
        'outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
        'transition-colors duration-75 motion-reduce:transition-none',
        'group-data-[variant=line]/tabs-list:relative group-data-[variant=line]/tabs-list:shrink-0 group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:px-3 group-data-[variant=line]/tabs-list:font-semibold group-data-[variant=line]/tabs-list:hover:text-foreground',
        'group-data-[variant=line]/tabs-list:data-active:bg-transparent group-data-[variant=line]/tabs-list:data-active:ring-0 group-data-[variant=line]/tabs-list:data-active:text-foreground',
        'group-data-[variant=line]/tabs-list:after:absolute group-data-[variant=line]/tabs-list:after:inset-x-0 group-data-[variant=line]/tabs-list:after:bottom-0 group-data-[variant=line]/tabs-list:after:h-0.5 group-data-[variant=line]/tabs-list:after:rounded-full group-data-[variant=line]/tabs-list:after:bg-primary group-data-[variant=line]/tabs-list:after:opacity-0 group-data-[variant=line]/tabs-list:data-active:after:opacity-100',
        className
      )}
      {...props}
    />
  );
}

function McTabsPanel({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-panel"
      className={cn('flex-1 text-sm text-foreground outline-none', className)}
      {...props}
    />
  );
}

export { McTabs, McTabsList, McTabsTrigger, McTabsPanel };
