// Tidal Hours. Original generative score for six movements, rendered as stereo PCM.
// Each movement has its own mode, pulse, chord route, recurring theme and spatial mix.
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

enum { RATE = 48000, TABLE = 32768, VOICES = 96 };
static double wave[TABLE], echoes[2][RATE];
static uint32_t seed;
static double random01(void) {
    seed = seed * 1664525u + 1013904223u;
    return seed / 4294967296.0;
}
static double sine(uint32_t phase) {
    unsigned i = phase >> 17;
    return wave[i] + (wave[(i+1) % TABLE] - wave[i]) * ((phase & 131071u) / 131072.0);
}
static uint32_t step(double hz) { return (uint32_t)(hz * 4294967296.0 / RATE); }

typedef struct {
    int tonic, bpm, scale[7], chords[8], motif[8];
    double kick, sparkle;
} Score;
static const Score scores[6] = {
    {50,64,{0,2,3,5,7,9,10},{0,3,0,6,2,1,3,0},{2,4,8,7,4,3,2,0},.030,.72},
    {53,78,{0,2,4,6,7,9,11},{0,1,2,4,5,4,1,0},{4,7,6,8,9,6,4,1},.090,1.3},
    {45,72,{0,2,3,5,7,8,10},{0,5,2,6,0,3,5,4},{7,4,2,3,4,2,1,0},.120,.95},
    {47,60,{0,2,3,5,7,9,10},{0,2,3,1,0,3,6,0},{4,3,2,0,1,2,6,4},.015,.65},
    {48,96,{0,2,4,5,7,9,10},{0,6,3,0,5,3,6,4},{0,4,2,4,6,8,7,4},.145,1.2},
    {53,80,{0,2,4,5,7,9,11},{0,2,3,5,1,4,3,0},{7,8,9,11,9,7,4,2},.076,.88}
};
static const Score *score;
static double pitch(int degree) {
    int n = degree + 28;
    return 440 * exp2((score->tonic + score->scale[n % 7] + 12 * (n / 7 - 4) - 69) / 12.);
}

typedef struct {
    uint32_t phase, delta, overtone, drift;
    double left, right, level, attack, decay, color;
} Voice;
static Voice pool[VOICES];
static void note(double hz, double gain, double pan, double attack, double life, double color) {
    Voice *v = pool;
    for (int i = 0; i < VOICES; ++i) {
        if (pool[i].level < v->level) v = pool+i;
    }
    *v = (Voice){0, step(hz), 0, step(hz * (2.002 + .002*random01())),
        gain * sqrt(1-pan), gain * sqrt(1+pan), 1, 1, exp(-5/(RATE*life)), color};
    // Start at zero, blend a detuned upper partial into the attack.
    v->attack = exp(-1/(RATE*attack));
}
static double attacks[VOICES];
static double renderVoice(Voice *v, int i) {
    if (v->level == 1) attacks[i] = 1;
    attacks[i] *= v->attack;
    v->level *= v->decay;
    v->phase += v->delta;
    v->overtone += v->drift;
    return (sine(v->phase) + v->color*v->level*sine(v->overtone)) * v->level * (1-attacks[i]);
}

static double drum, click;
static uint32_t thump;
static void arrange(int tick, double beat, double arc) {
    int bar = tick/16, pos = tick%16, phrase = bar/8;
    int direction = phrase % 5 == 3 ? -1 : 1;
    int chord = score->chords[(8+direction*(bar%8))%8];
    if (chord > 4) chord -= 7;
    // Rotate the voicing in the middle sections. Widen the pads as the theme rises.
    if (!pos) {
        for (int i = 0; i < 4; ++i) {
            int degree = chord + 2*i + ((i == 0 && phrase%3 == 2) ? 7 : 0);
            double pan = (i%2 ? 1 : -1) * (.2 + .33*random01());
            note(pitch(degree), .065, pan, beat*.7, beat*15, .16);
            note(pitch(degree)*.9968, .043, -pan, beat*.9, beat*13, .22);
        }
    }
    if (!pos || (pos==8 && arc>.28)) {
        note(pitch(chord-7+(pos && bar%3 == 1 ? 4 : 0)), .158, 0, .034, 9*beat, .29);
    }
    if ((pos%4 == 0 || (pos==7 && arc>.55)) && random01()<.48+arc*.45) {
        int degree = chord + score->motif[(bar+pos/2+phrase/3)%8] + 7;
        note(pitch(degree), (.034+.06*arc)*score->sparkle, random01()-.5, .008, beat*4.8, .47);
    }
    if (pos%2 && arc>.22 && random01()<arc*.8) {
        int degree = chord + 7 + 2*((pos/2+bar+phrase)%4);
        note(pitch(degree), .047*arc, random01()*1.55-.775, .002, beat*1.6, .76);
    }
    if (pos%4==0 && arc>.29 && (pos%8==0 || arc>.72)) {
        drum = score->kick * arc;
        thump = 0;
    }
    if (arc>.4 && pos%2 && random01()<.75) click = .15*score->kick*arc;
}
int main(int argc, char **argv) {
    if (argc!=3) return 1;
    int movement = atoi(argv[1]), seconds = atoi(argv[2]);
    if (movement<0 || movement>=6 || seconds<1 || seconds>900) return 1;
    score = &scores[movement];
    seed = 134057u + movement;
    for (int i=0; i<TABLE; ++i) wave[i] = sin(6.283185307179586*i/TABLE);
    int frames = seconds * RATE;
    double beat = 60./score->bpm;
    int delay[] = {(int)(RATE*beat*.75), (int)(RATE*beat*.625)};
    int16_t block[2*4800];
    int tick=0;
    double arc=0, hiss=0;
    for (int frame=0; frame<frames; ++frame) {
        if (frame >= (int)round(tick*beat*RATE/2)) {
            double progress = (double)frame/frames;
            double swell = sin(progress * 3.14159265359);
            arc = swell*(.63+.29*sin(tick*.017+movement)+.08*cos(tick*.039));
            arrange(tick++, beat, arc);
        }
        double l=0, r=0;
        for (int i=0; i<VOICES; ++i) {
            Voice *v = pool+i;
            if (v->level < .00004) continue;
            double value = renderVoice(v,i);
            l += value*v->left;
            r += value*v->right;
        }
        thump += step(48 + 680*drum);
        double noise = random01()-.5;
        double rhythm = sine(thump)*drum + click*(noise-hiss);
        hiss = noise;
        drum *= .99964;
        click *= .9978;
        double a=echoes[0][frame%delay[0]], b=echoes[1][frame%delay[1]];
        echoes[0][frame%delay[0]] = .42*l + .48*b;
        echoes[1][frame%delay[1]] = .42*r + .48*a;
        double fade=fmin(1, fmin(frame,frames-frame-1)/fmin(4.*RATE, frames*.15));
        fade = fade*fade*(3-2*fade);
        int k = 2*(frame%4800);
        block[k]   = (int16_t)lrint(29500*fade*tanh(1.48*(l+b+rhythm)));
        block[k+1] = (int16_t)lrint(29500*fade*tanh(1.48*(r+a+rhythm)));
        if (k == 9598 && fwrite(block, sizeof(block), 1, stdout)!=1) return 2;
    }
    return fflush(stdout) == 0 ? 0 : 2;
}
