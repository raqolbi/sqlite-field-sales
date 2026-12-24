<script>
  import { products, saveOrder } from "./lib/orders.js";
  import { saveVisit } from "./lib/visits.js";

  let { customer, saved, back } = $props();

  let note = $state("");
  let deliverOn = $state("");
  let lines = $state([]);
  let busy = $state(false);

  products().then((all) => (lines = all.map((product) => ({ ...product, quantity: 0 }))));

  const chosen = $derived(lines.filter((line) => line.quantity > 0));
  const total = $derived(chosen.reduce((sum, line) => sum + line.quantity * line.price, 0));

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    busy = true;
    try {
      if (chosen.length) {
        await saveOrder(
          customer.id,
          chosen.map(({ id, quantity, price }) => ({ product_id: id, quantity, price })),
          note,
          deliverOn || null,
        );
      } else {
        await saveVisit(customer.id, note);
      }
      saved();
    } finally {
      busy = false;
    }
  }
</script>

<form onsubmit={save}>
  <h2>{customer.name}</h2>
  {#each lines as line (line.id)}
    <label>
      <span>{line.name}<small>{line.price.toLocaleString("id-ID")}</small></span>
      <input type="number" min="0" max="999" bind:value={line.quantity} />
    </label>
  {/each}
  <label class="date">
    Deliver on
    <input type="date" bind:value={deliverOn} />
  </label>
  <textarea bind:value={note} placeholder="What did they say?"></textarea>
  <p>Total: <strong>{total.toLocaleString("id-ID")}</strong></p>
  <button disabled={busy}>Save</button>
  <button type="button" class="quiet" onclick={back}>Back</button>
</form>
