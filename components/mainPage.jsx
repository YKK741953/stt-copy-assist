'use client'

import React from 'react'
import { createPortal } from 'react-dom'

import classes from './mainPage.module.css'

import { startStates } from './startbutton'

import ControlPanel from './controlPanel'
import Dialog from './dialog'
import SnackBar from './snackbar'
import Modal from './modal'
import Transcript from './transcript'

import { useAppStore } from '../stores/appStore'
import { useAppData } from '../stores/appData'

function buildTranscriptItem(result) {
    const segments = Array.isArray(result?.segments) ? result.segments.filter((item) => item?.text) : []
    const text = typeof result?.text === 'string'
        ? result.text.trim()
        : segments.map((item) => item.text).join('\n').trim()

    return {
        id: `${result?.datetime || Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        datetime: result?.datetime || new Date().toISOString(),
        text,
        segments: segments.length > 0 ? segments : (text ? [{ timestamp: 'full text', text }] : []),
    }
}

export default function MainPage() {

    const dataItems = useAppData((state) => state.items)
    const addDataItem = useAppData((state) => state.add)
    const deleteDataItem = useAppData((state) => state.delete)
    const clearDataItems = useAppData((state) => state.clear)

    const minDecibels = useAppStore((state) => state.threshold)
    const maxPause = useAppStore((state) => state.interval)
    const language = useAppStore((state) => state.language)
    const prompt = useAppStore((state) => state.prompt)

    const listRef = React.useRef(null)
    const mediaRef = React.useRef()
    const streamRef = React.useRef()
    const chunksRef = React.useRef([])
    const animFrame = React.useRef()
    const timerCount = React.useRef()
    const abortControllerRef = React.useRef()

    const startRef = React.useRef(startStates.default)
    const recordRef = React.useRef(false)
    const countDownRef = React.useRef(false)
    const countRef = React.useRef(0)
    const recordDateTime = React.useRef('')

    const [sendCount, setSendCount] = React.useState(0)
    const [isReady, setReady] = React.useState(false)
    const [isSupported, setSupported] = React.useState(true)
    const [isInitializing, setInitializing] = React.useState(false)
    const [errorMessage, setErrorMessage] = React.useState('')
    const [isRecording, setRecording] = React.useState(false)
    const [startState, setStartState] = React.useState(startStates.default)
    const [isCountDown, setCountDown] = React.useState(false)
    const [openSettings, setOpenSettings] = React.useState(false)
    const [snackMessage, setSnackMessage] = React.useState('')
    const [openModal, setOpenModal] = React.useState(false)
    const [pendingDeleteId, setPendingDeleteId] = React.useState('')
    const [isMounted, setMounted] = React.useState(false)

    React.useEffect(() => {
        abortControllerRef.current = new AbortController()
        setMounted(true)

        return () => {
            setMounted(false)

            try {
                if (abortControllerRef.current) {
                    abortControllerRef.current.abort()
                }

                if (streamRef.current) {
                    streamRef.current.getTracks().forEach((track) => track.stop())
                }
            } catch (error) {
                console.log(error)
            }
        }
    }, [])

    React.useEffect(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight
        }
    }, [dataItems])

    React.useEffect(() => {
        if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
            setSupported(false)
            setErrorMessage('This browser does not support microphone capture.')
        }

        return () => {
            try {
                window.cancelAnimationFrame(animFrame.current)
            } catch (error) {
                console.log(error)
            }
        }
    }, [minDecibels, maxPause])

    React.useEffect(() => {
        if (isCountDown) {
            timerCount.current = setInterval(() => {
                countRef.current += 100
            }, 100)
        }

        return () => {
            clearInterval(timerCount.current)
        }
    }, [isCountDown])

    const handleError = (error) => {
        console.log(error)

        if (error?.name === 'NotAllowedError') {
            setErrorMessage('Microphone permission was denied. Allow microphone access for this site and try again.')
            return
        }

        if (error?.name === 'NotReadableError') {
            setErrorMessage('The microphone is unavailable or already in use by another app.')
            return
        }

        if (error?.name === 'NotFoundError') {
            setErrorMessage('No microphone device was found.')
            return
        }

        if (error?.name === 'SecurityError') {
            setErrorMessage('Microphone access requires a secure context (HTTPS or localhost).')
            return
        }

        setErrorMessage('Failed to initialize the microphone.')
    }

    const handleStream = (stream) => {
        streamRef.current = stream
        setErrorMessage('')

        try {
            mediaRef.current = new MediaRecorder(stream, {
                audioBitsPerSecond: 128000,
                mimeType: 'audio/webm;codecs=opus',
            })
        } catch (error) {
            console.log(error)

            mediaRef.current = new MediaRecorder(stream, {
                audioBitsPerSecond: 128000,
            })
        }

        mediaRef.current.addEventListener('dataavailable', handleData)
        mediaRef.current.addEventListener('stop', handleStop)

        setReady(true)
        checkAudioLevel(stream)
    }

    const initializeMedia = async () => {
        if (isReady || isInitializing) {
            return true
        }

        if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
            setSupported(false)
            setErrorMessage('This browser does not support microphone capture.')
            return false
        }

        setInitializing(true)

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            handleStream(stream)
            return true
        } catch (error) {
            handleError(error)
            return false
        } finally {
            setInitializing(false)
        }
    }

    const checkAudioLevel = (stream) => {
        const audioContext = new AudioContext()
        const audioStreamSource = audioContext.createMediaStreamSource(stream)
        const analyser = audioContext.createAnalyser()
        analyser.maxDecibels = -10
        analyser.minDecibels = minDecibels
        audioStreamSource.connect(analyser)

        const bufferLength = analyser.frequencyBinCount
        const domainData = new Uint8Array(bufferLength)

        const detectSound = () => {
            let soundDetected = false

            analyser.getByteFrequencyData(domainData)

            for (let i = 0; i < bufferLength; i++) {
                if (domainData[i] > 0) {
                    soundDetected = true
                }
            }

            if (soundDetected) {
                if (recordRef.current) {
                    if (countDownRef.current) {
                        setCountDown(false)
                        countDownRef.current = false
                        countRef.current = 0
                    }
                } else if (startRef.current === startStates.active) {
                    recordDateTime.current = (new Date()).toISOString()

                    setRecording(true)
                    recordRef.current = true
                    setCountDown(false)
                    countDownRef.current = false
                    countRef.current = 0

                    mediaRef.current.start()
                }
            } else if (recordRef.current) {
                if (countDownRef.current) {
                    if (countRef.current >= maxPause && startRef.current === startStates.active) {
                        setRecording(false)
                        recordRef.current = false
                        setCountDown(false)
                        countDownRef.current = false
                        countRef.current = 0

                        mediaRef.current.stop()
                    }
                } else {
                    setCountDown(true)
                    countDownRef.current = true
                    countRef.current = 0
                }
            }

            animFrame.current = window.requestAnimationFrame(detectSound)
        }

        animFrame.current = window.requestAnimationFrame(detectSound)
    }

    const handleData = (e) => {
        chunksRef.current.push(e.data)
    }

    const handleStop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' })
        const datetime = recordDateTime.current
        const name = `file${Date.now()}${Math.round(Math.random() * 100000)}`
        const file = new File([blob], `${name}.webm`)

        chunksRef.current = []

        setSendCount((prev) => prev + 1)
        sendData(name, datetime, file)
    }

    const sendData = async (name, datetime, file) => {
        const options = {
            language,
            prompt,
        }

        const formData = new FormData()
        formData.append('file', file, `${name}.webm`)
        formData.append('name', name)
        formData.append('datetime', datetime)
        formData.append('options', JSON.stringify(options))

        try {
            const response = await fetch('/api/stt/transcribe/', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                },
                body: formData,
                signal: abortControllerRef.current.signal,
            })

            const result = await response.json()

            if (!response.ok) {
                throw new Error(result?.message || 'Failed to transcribe audio.')
            }

            const item = buildTranscriptItem(result)

            if (item.text) {
                addDataItem(item)
            }
        } catch (error) {
            console.log(error)
            setSnackMessage(error?.message || 'Failed to transcribe audio.')
        } finally {
            setSendCount((prev) => prev - 1)
        }
    }

    const copyToClipboard = async (text, message = 'Copied to clipboard.') => {
        try {
            await navigator.clipboard.writeText(text)
            setSnackMessage(message)
        } catch (error) {
            console.error(error)
            setSnackMessage('Failed to copy text.')
        }
    }

    const handleStart = () => {
        if (!isReady) {
            initializeMedia().then((ok) => {
                if (ok) {
                    startRef.current = startStates.active
                    setStartState(startStates.active)
                }
            })
            return
        }

        if (startRef.current === startStates.default) {
            startRef.current = startStates.active
            setStartState(startStates.active)
            return
        }

        if (mediaRef.current?.state !== 'inactive') {
            mediaRef.current.stop()
        }

        setRecording(false)
        recordRef.current = false
        setCountDown(false)
        countDownRef.current = false
        countRef.current = 0
        startRef.current = startStates.default
        setStartState(startStates.default)
    }

    const handleDelete = (id) => {
        setPendingDeleteId(id)
        setOpenModal(true)
    }

    const handleConfirmDelete = () => {
        deleteDataItem(pendingDeleteId)
        setPendingDeleteId('')
        setOpenModal(false)
    }

    const handleClearAll = () => {
        clearDataItems()
        setSnackMessage('Cleared this session.')
    }

    const statusText = sendCount > 0
        ? 'Recognizing...'
        : isRecording
            ? 'Recording...'
            : isInitializing
                ? 'Waiting for microphone permission...'
                : !isReady
                    ? 'Microphone not ready'
            : startState === startStates.active
                ? 'Waiting for voice...'
                : 'Ready'

    return (
        <div className={classes.container}>
            <div className={classes.header}>
                <div>
                    <h1 className={classes.title}>STT Copy Assist</h1>
                    <p className={classes.subtitle}>Record, transcribe, and copy segments without leaving text behind in browser storage.</p>
                </div>
                <div className={classes.status}>{statusText}</div>
            </div>

            <div ref={listRef} className={classes.main}>
                {!isReady && (
                    <div className={classes.mainError}>
                        <span className={classes.error}>{errorMessage}</span>
                    </div>
                )}

                {isMounted && isReady && dataItems.length === 0 && (
                    <div className={classes.mainError}>
                        <span className={classes.info}>No transcripts in this session.</span>
                    </div>
                )}

                {isMounted && isReady && dataItems.length > 0 && (
                    <div className={classes.list}>
                        <div className={classes.listActions}>
                            <button className={classes.secondaryButton} onClick={() => copyToClipboard(dataItems.map((item) => item.text).join('\n\n'), 'Copied all transcripts.')}>
                                Copy session
                            </button>
                            <button className={classes.secondaryButton} onClick={handleClearAll}>
                                Clear session
                            </button>
                        </div>

                        {dataItems.map((item) => (
                            <Transcript
                            key={item.id}
                            {...item}
                            onCopySegment={(text) => copyToClipboard(text, 'Copied block.')}
                            onCopyAll={(text) => copyToClipboard(text, 'Copied transcript.')}
                            onDelete={handleDelete}
                            />
                        ))}
                    </div>
                )}
            </div>

            <div className={classes.control}>
                <ControlPanel
                state={startState}
                isSignalOn={sendCount > 0}
                isRecording={isRecording}
                disabled={!isSupported || isInitializing}
                disabledSetting={startState === startStates.active}
                onStartClick={handleStart}
                onSettingsClick={() => setOpenSettings(true)}
                />
            </div>

            {openSettings && isMounted && createPortal(
                <Dialog onClose={() => setOpenSettings(false)} />,
                document.body,
            )}

            {Boolean(snackMessage) && isMounted && createPortal(
                <SnackBar onClose={() => setSnackMessage('')} text={snackMessage} />,
                document.body,
            )}

            {openModal && isMounted && createPortal(
                <Modal
                text="Delete this transcript from the current session?"
                buttonText="Delete"
                onButtonClick={handleConfirmDelete}
                onCancel={() => {
                    setPendingDeleteId('')
                    setOpenModal(false)
                }}
                />,
                document.body,
            )}
        </div>
    )
}
