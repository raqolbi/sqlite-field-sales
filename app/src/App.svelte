<script>
  import { onState } from "./lib/db.js";
  import { customers, saveVisit } from "./lib/visits.js";

  let state = $state("opening");
  let problem = $state("");
  let list = $state([]);
  let search = $state("");
  let chosen = $state(null);
  let note = $state("");

  onState((now, message) => {
    state = now;
    problem = message ?? "";
    if (now === "open") refresh();
  });

  async function refresh() {
    list = await customers(search);
  }

  async function save(event) {
    event.preventDefault();
    await saveVisit(chosen.id, note);
    note = "";
    chosen = null;
    await refresh();
  }
</script>

<h1>Field sales</h1>

{#if state === "opening"}
  <p>One moment...</p>
{:else if state === "elsewhere"}
  <p class="warning">The app is open in another tab. Close that one, and this one goes on by itself.</p>
{:else if state === "failed"}
  <p class="warning">This browser cannot keep your work, so the app does not start. ({problem})</p>
{:else}
  <input type="search" placeholder="Search a customer" bind:value={search} oninput={refresh} />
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
  {#if chosen}
    <form onsubmit={save}>
      <h2>Visit to {chosen.name}</h2>
      <textarea bind:value={note} placeholder="What did they say?"></textarea>
      <button>Save the visit</button>
    </form>
  {/if}
{/if}
