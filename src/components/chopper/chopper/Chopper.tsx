import * as React from 'react';
import './Chopper.css'
import AudioWithTranscript from '../../../types/interfaces/audioWithTranscript/audioWithTranscript';
import FileSelector from './fileSelector/FileSelector';
import Slicer from './slicer/Slicer';
import Joiner from './joiner/Joiner';
import Range from '../../../types/interfaces/range/range';
import StubAudioPair from '../../../types/interfaces/stubRangePair/stubAudioPair';
import Finalizer from './finalizer/Finalizer';
import FlashcardFormatter from './flashcardFormatter/FlashcardFormatter';
import { chopAudio } from '../../../helpers/chopAudio/chopAudio';

interface ChopperProps {

}

/**
* The main component of the app, which the user interacts with to split an audio file / transcript into multiple smaller files and transcripts.
* @returns {JSX.Element | null}
*/
function Chopper(props: ChopperProps): JSX.Element | null {

  const sliceRequest = React.useRef(0);
  const [currentStep, setCurrentStep] = React.useState<number>(0);
  const [originalFile, setOriginalFile] = React.useState<AudioWithTranscript>({ audioFile: undefined, transcript: '' });
  const [ranges, setRanges] = React.useState<Range[]>([]);
  const [pairs, setPairs] = React.useState<StubAudioPair[]>([]);

  const handleUpdateOriginalFile = (file: AudioWithTranscript | null) => {
    if (file?.audioFile !== originalFile.audioFile) setRanges([]);
    if (file?.audioFile !== originalFile.audioFile || file?.transcript !== originalFile.transcript) setPairs([]);
    if (file == null) setOriginalFile({ audioFile: undefined, transcript: ''})
    else setOriginalFile(file);
  }

  const handleRangesChange = (updated: Range[]) => {
    setRanges(updated);
    if (!updated.length) setPairs([]);
  }

  const handleUpdateSections = async (sections: Range[]) => {
    if (originalFile.audioFile == null) return;
    const request = ++sliceRequest.current;
    const sorted = [...sections].sort((a, b) => a.from - b.from);
    const slices: {audio: Blob, range: Range}[] | null = await chopAudio(originalFile.audioFile, sorted);
    if (request !== sliceRequest.current || slices == null) return;
    // chopAudio keeps the range objects, so moving a slice does not move its text to another slice.
    const saved = new Map(pairs.map(pair => [pair.range, pair.stub]));
    setRanges(sorted);
    setPairs(slices.map(slice => ({
      ...slice,
      stub: saved.get(slice.range) ?? originalFile.transcript
    })));
    goToStep(2);
  }

  const handlePairsChange = (updated: StubAudioPair[]) => {
    if (updated.length < pairs.length) {
      const remaining = new Set(updated.map(pair => pair.range));
      setRanges(ranges.filter(range => remaining.has(range)));
    }
    setPairs(updated);
  }

  const handleSetPairs = (pairs: StubAudioPair[]) => {
    setPairs(pairs);
    goToStep(3);
  }

  const goBack = () => {
    if (currentStep < 1) return;
    goToStep(currentStep - 1);
  }

  const startOver = () => {
    handleUpdateOriginalFile(null);
    goToStep(0);
  }

  const goToStep = (step: number) => {
    sliceRequest.current++;
    setCurrentStep(step);
  }

  function displayCurrentStep(): JSX.Element | null {
    switch (currentStep) {
      case 0:
        return <FileSelector handleContinue={() => goToStep(1)} updateOriginalFile={handleUpdateOriginalFile} originalFile={originalFile} />
    
      case 1:
        return <Slicer initialSections={ranges} onSectionsChange={handleRangesChange} handleUpdateSections={handleUpdateSections} originalFile={originalFile} />

      case 2:
        return <Joiner handleSetPairs={handleSetPairs} originalFile={originalFile} pairs={pairs} onPairsChange={handlePairsChange} />

      case 3:
        return <Finalizer handleSelectFlashcardFormat={() => goToStep(4)} pairs={pairs} />

      case 4:
        return <FlashcardFormatter originalAudioFile={originalFile.audioFile} pairs={pairs} />

      default:
        return null;
    }
  }

  return (
    <div className='chopper-wrapper'>
      <div className='chopper-body'>
        <audio id='audio-player'></audio>
        {displayCurrentStep()}
      </div>
      <div className='chopper-footer'>
        <button disabled={currentStep < 1} onClick={goBack}>Go Back</button>
        <button onClick={startOver}>Start Over</button>
      </div>
    </div>
  );
}

export default Chopper;