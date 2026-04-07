import React from 'react'
import PropTypes from 'prop-types'

import DeleteIcon from './delete'

import classes from './transcript.module.css'

const formatNumber = (n) => n < 10 ? '0' + n : n

const formatDateTime = (s) => {
    const date = new Date(s)

    const syear = date.getFullYear()
    let smonth = date.getMonth() + 1
    let sdate = date.getDate()

    let shour = date.getHours()
    let smins = date.getMinutes()
    let ssecs = date.getSeconds()

    smonth = formatNumber(smonth)
    sdate = formatNumber(sdate)

    shour = formatNumber(shour)
    smins = formatNumber(smins)
    ssecs = formatNumber(ssecs)

    return [[syear, smonth, sdate].join('-'), [shour, smins, ssecs].join(':')].join(' ')
}

export default function Transcript({
    id = '',
    datetime = '',
    text = '',
    segments = [],
    onCopySegment = undefined,
    onCopyAll = undefined,
    onDelete = undefined,
}) {

    const handleDelete = (e) => {
        e.stopPropagation()
        e.preventDefault()
        onDelete(id)
    }

    return (
        <div className={classes.container}>
            <div className={classes.top}>
                <div className={classes.datetime}>{ formatDateTime(datetime) }</div>
                <div className={classes.actions}>
                    <button className={classes.actionButton} onClick={() => onCopyAll(text)}>Copy all</button>
                    <div onClick={handleDelete} className={classes.iconButton}>
                        <DeleteIcon color="#fff" />
                    </div>
                </div>
            </div>
            <div className={classes.list}>
            {
                segments.map((item, index) => {
                    return (
                        <button key={index} className={classes.item} onClick={() => onCopySegment(item.text)} type="button">
                            <div className={classes.timestamp}>{ item.timestamp }</div>
                            <div className={classes.text}>{ item.text }</div>
                        </button>
                    )
                })
            }
            </div>
        </div>
    )
}

Transcript.propTypes = {
    /**
     * Stable item id
     */
    id: PropTypes.string,
    /**
     * DateTime when audio data is recorded
     */
    datetime: PropTypes.string,
    /**
     * Full transcript text
     */
    text: PropTypes.string,
    /**
     * Segment items
     */
    segments: PropTypes.array,
    /**
     * Copy one segment
     */
    onCopySegment: PropTypes.func,
    /**
     * Copy full text
     */
    onCopyAll: PropTypes.func,
    /**
     * Delete event handler
     */
    onDelete: PropTypes.func,
}
