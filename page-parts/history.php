<?php

if (!$state || !count($history))
	return;

?>
<div>
	<h2 class="mt-3">History</h2>
	<div class="table-responsive">
		<table class="table table-sm">
			<thead>
				<tr>
					<th scope="col">#</th>
					<th scope="col">Player</th>
					<th scope="col">Score</th>
					<th scope="col">Cards</th>
				</tr>
			</thead>
			<tbody>
			<?php $hf = count($history) - 1; $ht = max(0, $hf - 10); for ($n = $hf; $n >= $ht; $n--) : $h = $history[$n]; ?>
				<?php foreach ($players as $i => $p) : ?>
				<tr>
					<?php if ($i === 0) : ?>
					<th scope="row" rowspan="<?= count($players) ?>"><?= $n + 1 ?></th>
					<?php endif ?>
					<td>#<?= $i + 1 ?></td>
					<td><?= score($h['player_cards'][$p]) ?></td>
					<td><?= implode(', ', $h['player_cards'][$p]) ?></td>
				</tr>
				<?php endforeach ?>
			<?php endfor ?>
				
			</tbody>
		</table>
	</div>
</div>