import React, { PropsWithChildren, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Burger, Drawer } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';

/**
 * Burger button + drawer used by the navigation bars below the `md` breakpoint.
 * Visibility is handled with CSS (`md:hidden`) so server and client render the same markup.
 * The drawer closes whenever the route changes.
 */
const MobileNavMenu = ({ children }: PropsWithChildren) => {
  const [opened, { toggle, close }] = useDisclosure(false);
  const pathname = usePathname();

  useEffect(() => {
    close();
  }, [pathname, close]);

  return (
    <div className="md:hidden flex items-center ml-auto pr-3 py-4">
      <Burger
        opened={opened}
        onClick={toggle}
        aria-label={'Toggle navigation'}
        aria-expanded={opened}
      />
      <Drawer
        opened={opened}
        onClose={close}
        position="right"
        size="xs"
        aria-label="main navigation"
        closeButtonProps={{ 'aria-label': 'Close Menu' }}
        classNames={{
          body: 'flex flex-col gap-1 [&>*]:!border-x-0 [&>[data-current]]:!border-b-0 [&>[data-current]]:bg-accent-lightest',
        }}
      >
        {children}
      </Drawer>
    </div>
  );
};

export default MobileNavMenu;
