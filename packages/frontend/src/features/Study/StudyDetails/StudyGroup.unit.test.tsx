import { fireEvent, render, waitFor } from '../../../utils/testing';
import type { JSONObject } from '@gen3/core';
import StudyGroup from './StudyGroup';

// a folded field is hidden: not rendered, or rendered but not visible
const isShown = (element: HTMLElement | null) => {
  if (!element) return false;
  try {
    expect(element).toBeVisible();
    return true;
  } catch {
    return false;
  }
};
import type { StudyDetailsField } from '../types';

// the download list (and the session code it imports) is not used here
jest.mock('./StudyItems/Renderers/DataDownloadListField', () => ({
  __esModule: true,
  default: () => null,
}));

const data: JSONObject = { project_number: '1U18EB029257-01' };

const fields: StudyDetailsField[] = [
  {
    name: 'Project Number',
    field: 'project_number',
    label: 'Project Number',
    contentType: 'string',
  },
];

describe('StudyGroup', () => {
  it('shows header and fields, without a toggle, by default', () => {
    const { getByText, queryByTestId } = render(
      <StudyGroup data={data} header="Award" fields={fields} />,
    );
    expect(getByText('Award')).toBeInTheDocument();
    expect(getByText('1U18EB029257-01')).toBeVisible();
    expect(queryByTestId('study-group-toggle')).not.toBeInTheDocument();
  });

  it('collapsible: starts open and folds on a header click', async () => {
    const { getByTestId, queryByText } = render(
      <StudyGroup data={data} header="Award" fields={fields} collapsible />,
    );
    const toggle = getByTestId('study-group-toggle');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(isShown(queryByText('1U18EB029257-01'))).toBe(true);
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() =>
      expect(isShown(queryByText('1U18EB029257-01'))).toBe(false),
    );
  });

  it('defaultCollapsed: starts folded and unfolds on a header click', async () => {
    const { getByTestId, queryByText } = render(
      <StudyGroup
        data={data}
        header="Award"
        fields={fields}
        collapsible
        defaultCollapsed
      />,
    );
    const toggle = getByTestId('study-group-toggle');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(isShown(queryByText('1U18EB029257-01'))).toBe(false);
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() =>
      expect(isShown(queryByText('1U18EB029257-01'))).toBe(true),
    );
  });

  it('defaultCollapsed without collapsible is ignored', () => {
    const { getByText, queryByTestId } = render(
      <StudyGroup
        data={data}
        header="Award"
        fields={fields}
        defaultCollapsed
      />,
    );
    expect(getByText('1U18EB029257-01')).toBeVisible();
    expect(queryByTestId('study-group-toggle')).not.toBeInTheDocument();
  });

  it('a group without content is left out, also when collapsible', () => {
    const { queryByText } = render(
      <StudyGroup data={{}} header="Award" fields={fields} collapsible />,
    );
    expect(queryByText('Award')).not.toBeInTheDocument();
  });
});
