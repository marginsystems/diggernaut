const Key = {
    _pressed: {},
    _justPressed: {},
    _released: {},

    SHIFT: 16,
    ESCAPE: 27,
    LEFT: 37,
    UP: 38,
    RIGHT: 39,
    DOWN: 40,
    SPACE: 32,
    ENTER: 13,
    ONE: 49,
    TWO: 50,
    THREE: 51,
    FOUR: 52,
    a: 65,
    b: 66,
    c: 67,
    d: 68,
    f: 70,
    i: 73,
    j: 74,
    k: 75,
    l: 76,
    m: 77,
    o: 79,
    p: 80,
    r: 82,
    s: 83,
    w: 87,
    x: 88,
    z: 90,

    isDown(keyCode) {
        return !!this._pressed[keyCode];
    },

    justPressed(keyCode) {
        return !!this._justPressed[keyCode];
    },

    justReleased(keyCode) {
        return !!this._released[keyCode];
    },

    onKeydown(event) {
        const code = event.keyCode || event.which;
        if (code === 32 || code === 37 || code === 38 || code === 39 || code === 40) {
            event.preventDefault();
        }
        if (window.SFX) window.SFX.unlock();
        if (!this._pressed[code]) {
            this._justPressed[code] = true;
        }
        this._pressed[code] = true;
    },

    onKeyup(event) {
        const code = event.keyCode || event.which;
        this._released[code] = true;
        delete this._pressed[code];
    },

    setVirtual(code, down) {
        if (window.SFX) window.SFX.unlock();
        if (down) {
            if (!this._pressed[code]) this._justPressed[code] = true;
            this._pressed[code] = true;
        } else {
            this._released[code] = true;
            delete this._pressed[code];
        }
    },

    clearAll() {
        this._pressed = {};
        this._justPressed = {};
        this._released = {};
    },

    update() {
        this._justPressed = {};
        this._released = {};
    }
};

function calculateMousePos(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
        x: (evt.clientX - rect.left) * scaleX,
        y: (evt.clientY - rect.top) * scaleY
    };
}

function distanceBetween(object1, object2) {
    const dx = object1.x - object2.x;
    const dy = object1.y - object2.y;
    return Math.sqrt(dx * dx + dy * dy);
}

function lerp(v0, v1, t) {
    return v0 + (v1 - v0) * t;
}

function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}

function inView(actor, pad = 120) {
    const screenX = actor.x - view.x;
    const screenY = actor.y - view.y;
    return (
        screenX > -pad &&
        screenX < canvas.width + pad &&
        screenY > -pad &&
        screenY < canvas.height + pad
    );
}

function screenShake(intensity) {
    if (window.CameraShake) {
        window.CameraShake.add(intensity);
    }
}

window.CameraShake = {
    trauma: 0,
    offsetX: 0,
    offsetY: 0,
    add(amount) {
        this.trauma = Math.min(14, Math.max(this.trauma, amount));
    },
    update() {
        if (this.trauma > 0.15) {
            this.offsetX = Math.round((Math.random() * 2 - 1) * this.trauma);
            this.offsetY = Math.round((Math.random() * 2 - 1) * this.trauma);
            this.trauma *= 0.82;
        } else {
            this.trauma = 0;
            this.offsetX = 0;
            this.offsetY = 0;
        }
    }
};
