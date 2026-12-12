(function (root) {
  const docs = [
    {
      id: "water",
      title: "The Alder Basin water survey",
      text: `# The Alder Basin water survey

## 01   Field conditions

Between May and September, the field crew returned to Alder Basin after twelve storms. Each visit began at the same two marked plots, one below the footbridge and one on the east bank.

Water gauges were read at dawn, before direct sun reached the valley floor. The crew logged the depth at each gauge and photographed the high-water mark.

## 02   Meadow restoration

The restored meadow retained 38% more rainwater than the untreated plot over the summer survey. Both plots received the same rainfall within the precision of the gauges.

Across the twelve storms, the restored meadow held an average of 24 litres of water per square metre, compared with 17.4 litres on the east bank.

The greatest difference appeared during the first six hours after a storm. By the following morning, the gap between the two gauges had usually narrowed.

## 03   Survey limits

The two plots differed slightly in soil depth before work began. A repeat survey should include a third untreated plot with deeper topsoil.

An early frost ended the autumn visits on 18 October. No winter readings are included in these figures.`,
    },
    {
      id: "flora",
      title: "Flowers of the upper valley",
      text: `# Flowers of the upper valley

## 01   Flowering calendar

The first marsh orchids flowered on 12 June in the damp patch north of the footbridge. The last petals were recorded in late July.

Red clover reached peak bloom in the second week of July. The flowers remained open several days longer along the shaded boundary than on the ridge.

## 02   Pollinator watch

The pollinator count reached 146 visits in a single hour on the western meadow. Most of the visits were clustered around clover and knapweed.

Bumblebees accounted for 82 pollinator visits, with hoverflies and solitary bees making up the remainder. The crew counted visits rather than individual insects.

During a second watch on the ridge, wind kept most insects close to the ground. The observers suspended counting when the first rain arrived.

## 03   Planting notes

Rangers gathered yellow rattle seed from the western meadow in August. The seed was spread by hand over three small trial patches.

The next flowering survey will follow the same footpath, with a second observer stationed beside the old stone wall.`,
    },
    {
      id: "trail",
      title: "Ridge trail maintenance log",
      text: `# Ridge trail maintenance log

## 01   Access

The north trail reopened on 9 August after the crew replaced two timber spans. A short diversion remains in place near the eastern gate.

The complete ridge trail measures 8.4 kilometres from the visitor centre to the lake. A shorter path returns to the car park at the lookout.

## 02   Maintenance costs

Trail repairs cost £4,800 in total, including timber, fixings and transport. The reserve supplied the remaining hand tools from its workshop.

The crew spent £1,250 on timber for the replacement footbridge. Reusing the original stone supports kept the work within budget.

## 03   Use and wear

The visitor counter logged 312 walkers during the first weekend after reopening. The busiest hour began shortly before noon.

A worn patch below the lookout has been covered with local gravel. Volunteers will inspect the surface after the next heavy rainfall.`,
    },
    {
      id: "weather",
      title: "Weather station notebook",
      text: `# Weather station notebook

## 01   Daily observations

The lowest night temperature recorded at the ridge station was −4 °C on 17 October. Frost settled in hollows near the upper lake.

The valley floor remained warmer at night than the exposed ridge. The temperature difference averaged 2.6 °C across the September readings.

## 02   Summer rain

The rain gauge collected 164 millimetres of rainfall in July. A single afternoon storm contributed nearly a quarter of that amount.

The longest dry spell lasted eleven days in August. During this period, the stream remained low enough to expose the gravel bar.

## 03   Instruments

The station logged wind speed every ten minutes using a cup anemometer. The wind sensor was mounted above the low shrubs on the western slope.

A spare battery was fitted on 3 September, following a brief interruption at sunrise. The absent samples were left blank in the export.`,
    },
  ].map((d) => ({ ...d, seed: true }));
  const cases = [
    ["How much more rainwater did the restored meadow retain?", "water-5"],
    [
      "How many litres of water per square metre did the meadow hold?",
      "water-6",
    ],
    ["When did the autumn visits end?", "water-10"],
    ["When did the marsh orchids flower?", "flora-2"],
    ["How high was the pollinator count?", "flora-5"],
    ["How many visits did bumblebees account for?", "flora-6"],
    ["How long is the ridge footpath?", "trail-3"],
    ["What was the price of path repairs?", "trail-5"],
    ["How many walkers did the visitor counter log?", "trail-8"],
    ["What was the lowest night temperature?", "weather-2"],
    ["How much rainfall fell in July?", "weather-5"],
    ["How often did the station log wind speed?", "weather-8"],
    ["Who won the presidential election?", null],
    ["What is the capital of Portugal?", null],
    ["What is the meadow parking tariff?", null],
    ["How much did a hotel room cost?", null],
  ];
  const api = { docs, cases };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Collection = api;
})(globalThis);
