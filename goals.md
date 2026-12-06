### Add-on Feature: Audio Cutter / MP3 Trimmer

Add an interactive audio trimming feature to every song.

#### 1. Audio Timeline
- Display an interactive audio waveform.
- Show audio duration and timeline in minutes/seconds.
- Allow users to seek and preview audio.
- Display Start Time and End Time.

#### 2. Drag & Select
- Provide two draggable markers:
  - Start Marker: Set the beginning of the audio clip.
  - End Marker: Set the ending of the audio clip.
- Users can drag both markers directly on the waveform.
- Highlight the selected audio section.
- Allow manual time input for precise selection.

#### 3. Mark Controls
- Mark Start: Set the current playback position as the start point.
- Mark End: Set the current playback position as the end point.
- Preview Selection: Play only the selected segment.
- Reset Selection: Return to the full audio duration.

#### 4. Download Selected Audio
- Add a prominent "Download Selected MP3" button.
- Download only the selected time range.
- Preserve MP3 format and audio quality where possible.
- Show processing status and download progress.
- Keep the original full-length download option.

#### 5. Technical Implementation
- Use FFmpeg on the backend for accurate audio trimming.
- Create API endpoint to process start_time and end_time.
- Validate that start_time is less than end_time and both are within the original audio duration.
- Generate a temporary trimmed MP3 file.
- Automatically clean up temporary files after download.
- Only process audio files owned by the application or authorized for processing.

#### 6. UI/UX
- Modern waveform editor.
- Draggable start/end handles.
- Clearly highlighted selected region.
- Responsive for desktop and mobile.
- Smooth interaction without page reload.

Make this feature fully functional and integrate it into the existing music player and download workflow.