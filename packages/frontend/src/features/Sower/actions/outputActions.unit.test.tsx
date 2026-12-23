import React from 'react';
import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { JobSaveOutputModal } from '../../../components/Modals/JobSaveOutputModal';
import { showSowerJobCompleteModalOutputAction } from './outputActions';

describe('showSowerJobCompleteModalOutputAction', () => {
  it('opens the job output when Download is clicked', async () => {
    const output = 'https://bucket.s3.amazonaws.com/export.zip?X-Amz-Expires=1';
    const open = jest.spyOn(window, 'open').mockImplementation(() => null);
    render(
      <MantineProvider>
        <ModalsProvider modals={{ jobSaveOutputModal: JobSaveOutputModal }}>
          <div />
        </ModalsProvider>
      </MantineProvider>,
    );

    await act(async () => {
      await showSowerJobCompleteModalOutputAction({
        parameters: { guid: 'job-1', output },
      });
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }));

    expect(open).toHaveBeenCalledWith(output, '_blank', expect.any(String));
  });
});
