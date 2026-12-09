  <!-- Appearance panel: AdminLTE's control sidebar, opened by the palette button in the top bar. -->
  <aside class="control-sidebar <?php echo $isDark ? 'control-sidebar-dark' : 'control-sidebar-light'; ?>">
    <div class="appearance-panel">
      <h5 class="mb-3">Appearance</h5>

      <h6>Theme</h6>
      <div class="theme-choices" role="group" aria-label="Theme">
        <?php $themeIcons = ['auto' => 'fas fa-desktop', 'light' => 'fas fa-sun', 'dark' => 'fas fa-moon']; ?>
        <?php foreach (THEMES as $key => $label): ?>
        <button type="button" class="theme-choice" data-theme-choice="<?php echo e($key); ?>" aria-pressed="<?php echo $prefs['theme'] === $key ? 'true' : 'false'; ?>">
          <i class="<?php echo e($themeIcons[$key]); ?>"></i><?php echo e($label); ?>
        </button>
        <?php endforeach; ?>
      </div>

      <h6>Colour</h6>
      <div class="accent-choices" role="group" aria-label="Colour">
        <?php foreach (ACCENTS as $key => [$label, $hex]): ?>
        <button type="button" class="accent-choice" style="--swatch: <?php echo e($hex); ?>" data-accent-choice="<?php echo e($key); ?>" title="<?php echo e($label); ?>" aria-label="<?php echo e($label); ?>" aria-pressed="<?php echo $prefs['accent'] === $key ? 'true' : 'false'; ?>">
          <i class="fas fa-check"></i>
        </button>
        <?php endforeach; ?>
      </div>

      <p class="small mt-4 mb-2" style="opacity: .7">Saved to your account, so it looks the same wherever you sign in.</p>
      <button type="button" class="btn btn-default btn-sm" data-appearance-reset><i class="fas fa-undo mr-1"></i> Back to the defaults</button>
    </div>
  </aside>
