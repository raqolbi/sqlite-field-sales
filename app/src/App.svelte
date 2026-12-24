<script>
  import Customer from "./Customer.svelte";
  import { onState } from "./lib/db.js";
  import { recentOrders, waitingCount } from "./lib/orders.js";
  import { startSync, sync } from "./lib/send.js";
  import { customers } from "./lib/visits.js";

  let state = $state("opening");
  let problem = $state("");
  let list = $state([]);
  let orders = $state([]);
  let waiting = $state(0);
  let search = $state("");
  let chosen = $state(null);

  onState((now, message) => {
    state = now;
    problem = message ?? "";
    if (now === "open") refresh().then(() => startSync(refresh));
  });

  async function refresh() {
    [list, orders, waiting] = await Promise.all([customers(search), recentOrders(), waitingCount()]);
  }

  async function saved() {
    chosen = null;
    await refresh();
    sync();
  }

  const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
</script>

<header>
  <h1>Field sales</h1>
  {#if waiting > 0}<strong class="waiting">{waiting} waiting</strong>{/if}
</header>

{#if state === "opening"}
  <p>One moment...</p>
{:else if state === "elsewhere"}
  <p class="warning">The app is open in another tab. Close that one, and this one goes on by itself.</p>
{:else if state === "failed"}
  <p class="warning">This device cannot keep your work, so the app does not start. ({problem})</p>
{:else if chosen}
  <Customer customer={chosen} {saved} back={() => (chosen = null)} />
{:else}
  <input type="search" placeholder="Search a customer" bind:value={search} oninput={refresh} />
  {#if !list.length && !search}<p>There is nothing here yet. The first time, the app needs a signal.</p>{/if}
  <ul>
    {#each list as customer (customer.id)}
      <li>
        <button onclick={() => (chosen = customer)}>
          <strong>{customer.name}</strong>, {customer.city}
          <small>{customer.last_visit ? `last visit ${customer.last_visit}` : "never visited"}</small>
        </button>
      </li>
    {/each}
  </ul>
  {#if orders.length}
    <h2>Orders</h2>
    <ul class="orders">
      {#each orders as order (order.id)}
        <li>
          {order.customer}, {rupiah.format(order.total)}
          <small class={order.state}>{order.state}{order.refused ? `: ${order.refused}` : ""}</small>
        </li>
      {/each}
    </ul>
  {/if}
{/if}
