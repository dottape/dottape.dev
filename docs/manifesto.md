# Manifesto

**We believe we can cultivate the ability to choose at any age.** People who grew up with a vast catalogue at their fingertips have just as much of an ear for music. Many of the tools we use every day give us few chances to practise choosing. We want to create one.

Having more music within reach than we could hear in a lifetime is an extraordinary gain. Yet we can spend an entire evening listening without once asking what we’d like to hear next. Often an algorithm has already made the choice for us.

DotTape starts with a question. What if you were choosing that next song for someone else?

One song can say “I miss you.” The one you play next can say “come back” or “goodbye.”

Between those two songs is a choice. That’s where your story begins.

## What you leave out

One thing about the audio cassette still matters to us today. **The limits of the medium gave weight to the act of choosing.**

You have four minutes left. There are two songs you love and room for one. You listen to both again, go back to the song before them and think about the person you’re making the tape for. Maybe you leave those four minutes blank. You realise the story has already ended.

That’s what it means to us to get down to the essentials. Know why each song belongs here. Know when to stop.

## Someone else’s time

When you ask someone to listen to a record, you’re asking for a piece of their day. Think about those minutes as you put the music together.

1. **Picture the listener.** A friend, someone you’ve yet to meet, yourself ten years from now.
2. **Choose a length.** A C30 gives you 15 minutes per side, a C60 gives you 30 and a C90 gives you 45.
3. **Decide how to begin and end.** Whose voice welcomes the listener? What sound stays with them when the room goes quiet?
4. **Listen in order.** What does the second song say while the first is still in your head?
5. **Try taking a song out.** Even your favourite. What can you hear more clearly without it?
6. **Find the turn.** What do you want to leave unresolved at the end of Side A? Who gets to speak on Side B?

The listener has a part to play, too. Stay with a record long enough and you might recognise a melody in the last song that you barely noticed in the first. You can pause, wind back or pick up tomorrow. The time you give that music is yours.

## Two people, one crossing

Imagine an independent band writing *Harbour Lights*, a concept album about two people saying goodbye at a ferry terminal.

![On Side A we hear the horn aboard a departing ferry. On Side B we hear it fade from the pier.](figures/harbour.svg "Fig. 02 · Harbour Lights")

**Side A · Leaving.** Every song is sung by the person on the ferry. In the closing track, *Low Water*, a guitar picks out a melody as the lights of the town fade from view. The last thing you hear is the ship’s horn.

**Side B · Staying.** The same horn sounds again, faint this time. You’re standing on the pier. The person who stayed behind sings the guitar melody, and the words tell you what they couldn’t say before the boat left.

The band knew where the tape would turn before they wrote the first song. That decision shaped the melodies, the voices and the way they recorded the harbour. We want artists to have a place to make albums that reward listening from beginning to end.

## The story on the cover

Imagine the cover of *Harbour Lights* as a view of the pier from the ferry. Turn it over and you see the ferry from the pier. Before you’ve heard a note, you’ve stood in both places.

![The unfolded Harbour Lights sleeve shows a ferry on the back and the pier on the front. Cream and vermilion labels identify the two sides.](figures/sleeve.svg "Fig. 09 · Harbour Lights · Sleeve and labels")

Open the fold-out insert, the J-card. Beside the lyrics to *Low Water*, you find a line of thanks. *To Jo, who kept the lights on at the end of the pier until we were out of sight.* The next time you hear the song, those lights are someone saying goodbye.

**The artist gets to decide what the listener discovers on the page.** A drawing on each side label, a photograph across the folds or a few lines in the booklet can carry a part of the story that no song tells.

[Open the illustrated edition and read the booklet](/playground/?example=illustrated)

## A tape for someone

What stays with us from Nick Hornby’s *High Fidelity* is the care that goes into making a tape for someone. You reveal something of yourself in the songs you choose. You reveal how well you know the other person in the way you put them together.

Imagine making a tape called *Local Voices* for a friend who’s never heard the independent bands in your town. You open with a live recording from the room where they all got their start. Before the next song, you record a few words of your own. “Listen for the woman singing harmony on the chorus.” When she opens Side B with a song she wrote, your friend already knows her voice.

Now you have four minutes left on Side B and two songs you can’t bear to leave out. Which one gets the last word?

```mermaid
%% Fig. 03 · Local Voices · Two possible endings
%% With four minutes left on Side B, choose the 3:35 live encore to end on applause or the 3:10 home demo to end on a breath.
flowchart LR
  focus["4:00 left on Side B"] --> live["Live encore · 3:35"]
  focus --> demo["Home demo · 3:10"]
  live --> cheers["End on applause"]
  demo --> breath["End on a breath"]
```

You choose the demo. Just before it ends, you hear the singer draw breath. That’s how you want your friend to meet your town.

## When the shop closes, the record stays

When you give someone a tape, you make a small promise. “You can play this again whenever you like.” We want that promise to outlive the app you use today.

Imagine the shop where you bought *Harbour Lights* closes down. The band still has the album. You still have your copy. Why should either of you need the shop to play it?

That’s why we chose to build **an independent open standard for digital cassettes**. Anyone can read the [DotTape specification](/spec/v0.1/) and build a compatible editor or player. We want artists and listeners to have a say in [how the format evolves](/governance/). No shop, payment service or player has exclusive rights to `.tape`.

**If you make music**, you can put together one edition and offer it on your website, at shows or through a label. Change distributors and the record goes with you, just as you made it. The side break, the artwork and the credit for the person who recorded the ferry horn all travel in the same file.

**If you listen**, you can keep a complete copy. With permission to play it offline, you can open it in another compatible player even after the shop closes. The horn still sounds on Side B. Jo’s name is still in the booklet. Anyone using a screen reader should be able to read those credits too.

The player remembers where you stopped. Turn the tape over halfway through a song and you’ll find yourself at the same physical point on the other side. Even the space left blank takes time to pass.

## One record can help pay for the next

Your friend writes back. “Who’s the singer who opens Side B of *Local Voices*? I want to buy her record.” Her name is in the credits. You made room for her on a tape. Now one more person wants to hear a whole album of hers.

**We propose letting artists decide how people can support them.** She could give the album away, welcome voluntary contributions, let listeners name their price with or without a minimum, or set a fixed price. She could take preorders for a cassette run with a printed booklet.

Your friend could help pay for her next recording session even if they only play this record once. Before paying, they should see how much goes to the artist and how much the service keeps. Their listening time is their own.

DotTape leaves these choices to artists and distributors. The standard sets no prices or fees. Putting someone’s recording on a mixtape and distributing it still requires permission.

## The tape you gave away

A dedication meant for one person should stay between the two of you.

Change the ending and you’ve made a new edition. The one you gave away keeps its own. Ten years from now, someone pressing play can still hear which song you chose to follow “I miss you.”
