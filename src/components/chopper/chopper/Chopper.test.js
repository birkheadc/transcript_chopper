import * as React from 'react';
import Chopper from './Chopper'
import { fireEvent, render, screen } from '@testing-library/react';

import createVolumeArray from '../../../helpers/createVolumeArray/createVolumeArray';

jest.mock('../../../helpers/chopAudio/chopAudio', () => ({
  chopAudio: async (_, ranges) => ranges.map(range => ({ audio: new Blob(), range }))
}));

describe('Chopper', () => {
  it('renders without crashing', () => {
    renderChopper();
  });

  it('keeps slices and edited text when going back and clears them on restart', async () => {
    await createVolumeArray(); // consume the failing response in setupTests
    renderChopper();
    const click = name => fireEvent.click(screen.getByRole('button', { name }));
    const file = new File(['sample'], 'sample.wav', { type: 'audio/wav' });
    fireEvent.change(document.getElementById('audioFile'), { target: { files: [file] } });
    fireEvent.change(screen.getByLabelText('Transcript'), { target: { value: 'original' } });
    click('Continue');
    await screen.findByText(/choose which slices/i);
    const area = document.getElementById('slicer-selector-wrapper');
    fireEvent.pointerDown(area, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(area, { clientX: 20, clientY: 20 });
    fireEvent.pointerUp(area, { clientX: 20, clientY: 20 });
    click('Add (A)');
    click('Finish (F)');
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'edited' } });
    click('Finish');
    click('Go Back');
    expect(screen.getByLabelText('Text')).toHaveValue('edited');
    click('Go Back');
    expect(await screen.findByLabelText('section-select')).toBeInTheDocument();
    click('Finish (F)');
    expect(await screen.findByLabelText('Text')).toHaveValue('edited');
    click('Go Back');
    await screen.findByLabelText('section-select');
    click('Go Back');
    expect(screen.getByLabelText('Transcript')).toHaveValue('original');
    click('Continue');
    await screen.findByLabelText('section-select');
    const confirm = jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    click('Delete All');
    expect(screen.getByLabelText('section-select')).toBeInTheDocument();
    click('Delete All');
    confirm.mockRestore();
    expect(screen.queryByLabelText('section-select')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finish (F)' })).toBeDisabled();
    click('Start Over');
    expect(screen.getByLabelText('Transcript')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  });
});

// Helpers

function renderChopper() {
  render(<Chopper />);
}