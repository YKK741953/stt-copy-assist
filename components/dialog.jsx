import React from 'react'
import PropTypes from 'prop-types'

import classes from './dialog.module.css'

import languages from '../assets/language-support.json'

import { useAppStore } from '../stores/appStore'

export default function Dialog({ onClose = undefined }) {

    const language = useAppStore((state) => state.language)
    const setLanguage = useAppStore((state) => state.setLanguage)

    const prompt = useAppStore((state) => state.prompt)
    const setPrompt = useAppStore((state) => state.setPrompt)

    const interval = useAppStore((state) => state.interval)
    const setInterval = useAppStore((state) => state.setInterval)

    const threshold = useAppStore((state) => state.threshold)
    const setThreshold = useAppStore((state) => state.setThreshold)

    return (
        <div className={classes.container}>
            <div className={classes.dialog}>
                <div className={classes.contents}>
                    <h4 className={classes.subtitle}>Recording</h4>
                    <div className={classes.item}>
                        <label className={classes.label}>MaxPause</label>
                        <select className={classes.select} value={interval} onChange={(e) => setInterval(e.target.value)}>
                            <option value={2500}>2500 ms</option>
                            <option value={3000}>3000 ms</option>
                            <option value={3500}>3500 ms</option>
                            <option value={4000}>4000 ms</option>
                            <option value={4500}>4500 ms</option>
                            <option value={5000}>5000 ms</option>
                        </select>
                    </div>
                    <div className={classes.item}>
                        <label className={classes.label}>MinDecibels</label>
                        <select className={classes.select} value={threshold} onChange={(e) => setThreshold(e.target.value)}>
                            <option value={-70}>-70 dB</option>
                            <option value={-65}>-65 dB</option>
                            <option value={-60}>-60 dB</option>
                            <option value={-55}>-55 dB</option>
                            <option value={-50}>-50 dB</option>
                            <option value={-45}>-45 dB</option>
                            <option value={-40}>-40 dB</option>
                            <option value={-35}>-35 dB</option>
                            <option value={-30}>-30 dB</option>
                        </select>
                    </div>
                    <h4 className={classes.subtitle}>Speech to Text</h4>
                    <div className={classes.item}>
                        <label className={classes.label}>Language</label>
                        <select className={classes.select} value={language} onChange={(e) => setLanguage(e.target.value)}>
                        {
                            languages.languages.map((item) => {
                                return <option key={item.code} value={item.code}>{ item.name }</option>
                            })
                        }
                        </select>
                    </div>
                    <div className={classes.item}>
                        <label className={classes.label}>Prompt</label>
                        <input
                        className={classes.select}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Optional hint for names or domain terms"
                        />
                    </div>
                </div>
                <div className={classes.action}>
                    <button className={classes.button} onClick={onClose}>Close</button>
                </div>
            </div>
        </div>
    )
}

Dialog.propTypes = {
    /**
     * Close dialog event handler
     */
    onClose: PropTypes.func
}
