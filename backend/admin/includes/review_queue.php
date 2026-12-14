<section class="card review-queue" id="review-queue" aria-labelledby="queue-heading">
  <div class="card-header d-flex align-items-center flex-wrap gap-2">
    <h2 class="card-title" id="queue-heading">Listing review queue</h2>
    <span class="small text-muted ms-auto"><i class="fas fa-sort-amount-down me-1" aria-hidden="true"></i>Oldest first</span>
  </div>
  <?php if ($queue): ?>
  <div class="queue-tools p-3 border-bottom" hidden>
    <label class="queue-search">
      <i class="fas fa-search text-muted" aria-hidden="true"></i>
      <input type="search" id="queue-search" class="form-control" placeholder="Search by house, area or landlord" aria-label="Search by house, area or landlord" autocomplete="off">
    </label>
    <div class="d-flex flex-wrap gap-2 mt-3" role="group" aria-label="Filter pending listings">
      <?php foreach ([
        ['all', 'All', count($queue)],
        ['late', 'Over 48 hours', $overdue],
        ['flagged', 'Flagged', $flagged],
        ['clear', 'Checks passed', count($queue) - $flagged],
      ] as [$key, $label, $total]): ?>
      <button type="button" class="queue-filter" data-filter="<?php echo $key; ?>" aria-pressed="<?php echo $key === 'all' ? 'true' : 'false'; ?>">
        <?php echo $label; ?> <span><?php echo $total; ?></span>
      </button>
      <?php endforeach; ?>
    </div>
    <div class="d-flex align-items-center gap-2 mt-2">
      <small class="text-muted" role="status" id="queue-count"></small>
      <button class="btn btn-link btn-sm ms-auto p-0" type="button" id="queue-reset" hidden>Reset filters</button>
    </div>
  </div>
  <ul class="list-unstyled mb-0">
    <?php foreach ($queue as $row):
      $submitted = $row['submitted_at'] ?? $row['created_at'];
      $warnings = $row['warnings'];
    ?>
    <li class="queue-item" data-late="<?php echo (int) $row['late']; ?>" data-check="<?php echo $warnings ? 'flagged' : 'clear'; ?>">
      <div class="queue-property">
        <h3 class="h6 mb-1 fw-semibold"><?php echo e($row['name']); ?></h3>
        <div class="small text-muted">
          <i class="fas fa-map-marker-alt me-1" aria-hidden="true"></i><?php echo e($row['area']); ?>
          <span class="mx-1">·</span><?php echo e(full_name($row)); ?>
        </div>
      </div>
      <div class="queue-time small">
        <span class="<?php echo $row['late'] ? 'text-danger-emphasis fw-semibold' : 'text-muted'; ?>" title="<?php echo e(nice_date($submitted, true)); ?>">
          <i class="far fa-clock me-1" aria-hidden="true"></i><?php echo e(time_ago($submitted)); ?>
        </span>
        <div><?php echo $row['rent'] === null ? 'No rent listed' : 'From ' . peso($row['rent']) . '/mo'; ?></div>
      </div>
      <?php if ($warnings): ?>
      <details class="queue-checks">
        <summary><i class="fas fa-exclamation-triangle me-1" aria-hidden="true"></i><?php echo count($warnings); ?> <?php echo count($warnings) === 1 ? 'flag' : 'flags'; ?> <i class="fas fa-chevron-down ms-1" aria-hidden="true"></i></summary>
        <ul class="mt-2 ps-3">
          <?php foreach ($warnings as $warning): ?><li><?php echo e($warning); ?></li><?php endforeach; ?>
        </ul>
      </details>
      <?php else: ?>
      <span class="queue-checks text-success-emphasis"><i class="fas fa-check-circle me-1" aria-hidden="true"></i>All checks passed</span>
      <?php endif; ?>
      <a class="btn bg-olive btn-sm" href="dashboard.php?page=view_listing&amp;id=<?php echo (int) $row['boarding_house_id']; ?>&amp;from=queue" aria-label="Review <?php echo e($row['name']); ?>">Review <i class="fas fa-arrow-right ms-1" aria-hidden="true"></i></a>
    </li>
    <?php endforeach; ?>
  </ul>
  <p class="p-4 text-muted text-center mb-0" id="queue-empty" hidden>No pending listings match your filters.</p>
  <div class="card-footer text-muted small">Flags highlight items to check. Every listing still needs an admin decision.</div>
  <script src="dist/js/review-queue.js?v=1"></script>
  <?php else: ?>
  <p class="text-muted p-4 mb-0"><i class="fas fa-check-circle text-success me-2" aria-hidden="true"></i>No listings waiting for review.</p>
  <?php endif; ?>
</section>
